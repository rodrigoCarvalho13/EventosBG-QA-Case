import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { corrigirPagamentoDuplo, persistirExpiradas } from "../../shared/expirarReservas.js";
import { listarTudo } from "../../shared/paginar.js";

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch(() => null);
    if (!user) return Response.json({ error: "Entre na sua conta." }, { status: 401 });

    const db = base44.asServiceRole.entities;
    const agora = new Date();
    const [comoCliente, comoMonitor] = await Promise.all([
      listarTudo(db.ReservaMonitor, { cliente_id: user.id }, { limit: 100 }),
      listarTudo(db.ReservaMonitor, { monitor_owner_id: user.id }, { limit: 100 }),
    ]);
    const vistas = new Map();
    for (const reserva of [...comoCliente, ...comoMonitor]) {
      if (reserva?.id) vistas.set(reserva.id, reserva);
    }
    const atualizadas = await persistirExpiradas(db, [...vistas.values()], agora);
    let pagamentos = 0;
    for (const reserva of atualizadas) {
      if (reserva?.status === "confirmada" && reserva.cliente_pago && reserva.monitor_pago) {
        await corrigirPagamentoDuplo(db, reserva);
        pagamentos += 1;
      }
    }
    const expiradas = atualizadas.filter((r) => r?.status === "expirada").length;
    return Response.json({ expiradas, pagamentos });
  } catch (error) {
    return Response.json({ error: error.message || "Não foi possível atualizar as reservas." }, { status: 500 });
  }
}
