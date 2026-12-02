import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { corrigirPagamentoDuplo, persistirExpiradas } from "../../shared/expirarReservas.js";
import { listarTudo } from "../../shared/paginar.js";
import { papelNaReserva, statusOcupaHorario, temConflito, transicaoReserva } from "../../shared/monitores.js";

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch(() => null);
    if (!user) return Response.json({ error: "Entre na sua conta." }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const db = base44.asServiceRole.entities;
    const agora = new Date();
    let reserva = body.reserva_id ? await db.ReservaMonitor.get(body.reserva_id).catch(() => null) : null;
    if (!reserva) return Response.json({ error: "Reserva não encontrada." }, { status: 404 });

    const papel = papelNaReserva(user, reserva);
    const [expirada] = await persistirExpiradas(db, [reserva], agora);
    reserva = expirada || reserva;
    if (reserva.status === "expirada") {
      return Response.json({ error: "Esta reserva expirou.", reserva }, { status: 400 });
    }

    const pagamento = body.acao === "pagamento_cliente" || body.acao === "pagamento_monitor";
    if (pagamento) {
      const fresca = await db.ReservaMonitor.get(reserva.id).catch(() => null);
      if (!fresca) return Response.json({ error: "Reserva não encontrada." }, { status: 404 });
      const [ainda] = await persistirExpiradas(db, [fresca], agora);
      if (ainda?.status === "expirada") {
        return Response.json({ error: "Esta reserva expirou.", reserva: ainda }, { status: 400 });
      }
      const base = await corrigirPagamentoDuplo(db, ainda);
      const resultado = transicaoReserva(base, papelNaReserva(user, base), body.acao, agora);
      if (resultado.patch?.status === "expirada") {
        const gravada = await db.ReservaMonitor.update(base.id, { status: "expirada" });
        return Response.json({ error: resultado.error, reserva: gravada }, { status: 400 });
      }
      if (resultado.error) {
        if (base.status === "paga" && base.cliente_pago && base.monitor_pago) {
          return Response.json({ reserva: base });
        }
        return Response.json({ error: resultado.error }, { status: 400 });
      }
      await db.ReservaMonitor.update(base.id, resultado.patch);
      const conferida = await db.ReservaMonitor.get(base.id).catch(() => null);
      const fechada = await corrigirPagamentoDuplo(db, conferida || { ...base, ...resultado.patch });
      return Response.json({ reserva: fechada });
    }

    if (body.acao === "confirmar" && reserva.status === "solicitada") {
      const doDia = await listarTudo(db.ReservaMonitor, { monitor_id: reserva.monitor_id, data: reserva.data }, { limit: 100 });
      const ocupando = doDia.filter((r) => statusOcupaHorario(r.status));
      if (temConflito(ocupando, { ...reserva, ignorarId: reserva.id })) {
        return Response.json({ error: "Esse horário está ocupado por outra reserva." }, { status: 409 });
      }
    }

    const resultado = transicaoReserva(reserva, papel, body.acao, agora);
    if (resultado.patch?.status === "expirada") {
      const gravada = await db.ReservaMonitor.update(reserva.id, { status: "expirada" });
      return Response.json({ error: resultado.error, reserva: gravada }, { status: 400 });
    }
    if (resultado.error) return Response.json({ error: resultado.error }, { status: 400 });

    const atualizada = await db.ReservaMonitor.update(reserva.id, resultado.patch);
    return Response.json({ reserva: { ...reserva, ...resultado.patch, ...atualizada } });
  } catch (error) {
    return Response.json({ error: error.message || "Não foi possível atualizar a reserva." }, { status: 500 });
  }
}
