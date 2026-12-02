import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { persistirExpiradas } from "../../shared/expirarReservas.js";
import { listarTudo } from "../../shared/paginar.js";
import {
  LIMITE_PENDENTES,
  datasNoHorizonte,
  ehAutoReserva,
  statusOcupaHorario,
  temConflito,
  validarPedidoReserva,
} from "../../shared/monitores.js";

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch(() => null);
    if (!user) return Response.json({ error: "Entre na sua conta para reservar." }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const db = base44.asServiceRole.entities;
    const agora = new Date();
    const monitor = body.monitor_id ? await db.Monitor.get(body.monitor_id).catch(() => null) : null;
    if (!monitor) return Response.json({ error: "Monitor não encontrado." }, { status: 404 });

    const donoId = monitor.owner_id || monitor.created_by_id || "";
    const contas = [];
    if (donoId) {
      const dono = await db.User.get(donoId).catch(() => null);
      if (dono) contas.push(dono);
    }
    if (monitor.created_by_id && monitor.created_by_id !== donoId) {
      const criador = await db.User.get(monitor.created_by_id).catch(() => null);
      if (criador) contas.push(criador);
    }
    const contatos = await listarTudo(db.ContatoMonitor, { monitor_id: monitor.id }, { limit: 5 }).catch(() => []);
    const emailContato = contatos.find((c) => c?.email)?.email || monitor.email || "";
    if (ehAutoReserva(user, { ...monitor, email: emailContato }, contas)) {
      return Response.json({ error: "Você não pode reservar o seu próprio perfil." }, { status: 400 });
    }

    const minhas = await listarTudo(db.ReservaMonitor, { cliente_id: user.id, status: "solicitada" }, { limit: 50 });
    const minhasAtualizadas = await persistirExpiradas(db, minhas, agora);
    const abertas = minhasAtualizadas.filter((r) => r.status === "solicitada");
    if (abertas.length >= LIMITE_PENDENTES) {
      return Response.json({ error: `Você já tem ${LIMITE_PENDENTES} solicitações em aberto. Cancele ou aguarde uma resposta antes de pedir outra.` }, { status: 400 });
    }

    const datas = datasNoHorizonte(agora);
    const existentes = await listarTudo(db.ReservaMonitor, { monitor_id: monitor.id }, { sort: "-data", limit: 100 });
    const vigentes = await persistirExpiradas(db, existentes.filter((r) => datas.includes(r.data) && statusOcupaHorario(r.status)), agora);
    const ocupados = vigentes.filter((r) => statusOcupaHorario(r.status) && datas.includes(r.data));
    const checagem = validarPedidoReserva(monitor, ocupados, body, agora);
    if (!checagem.ok) return Response.json({ error: checagem.erros[0], erros: checagem.erros }, { status: 400 });

    const criada = await db.ReservaMonitor.create({
      ...checagem.pedido,
      monitor_id: monitor.id,
      monitor_slug: monitor.slug || "",
      monitor_nome: monitor.name,
      monitor_owner_id: donoId,
      cliente_id: user.id,
      cliente_nome: user.full_name || user.email || "Cliente",
      cliente_email: user.email || "",
      status: "solicitada",
      cliente_pago: false,
      monitor_pago: false,
    });

    try {
      const deNovo = await listarTudo(db.ReservaMonitor, { monitor_id: monitor.id, data: checagem.pedido.data }, { limit: 100 });
      const conflito = temConflito(
        deNovo.filter((r) => r.id !== criada.id && statusOcupaHorario(r.status)),
        { ...checagem.pedido, ignorarId: criada.id }
      );
      if (conflito) {
        await db.ReservaMonitor.delete(criada.id).catch(() => null);
        return Response.json({ error: "Esse horário acabou de ser reservado. Escolha outro." }, { status: 409 });
      }
    } catch {
      // A leitura extra falhou; a checagem anterior já impediu conflito conhecido.
    }

    return Response.json({ reserva: criada });
  } catch (error) {
    return Response.json({ error: error.message || "Não foi possível solicitar a reserva." }, { status: 500 });
  }
}
