import { reservaDeveExpirar } from "./monitores.js";

export async function persistirExpiradas(db, reservas, agora) {
  const saida = [];
  for (const reserva of reservas || []) {
    if (!reserva?.id || !reservaDeveExpirar(reserva, agora)) {
      saida.push(reserva);
      continue;
    }
    const salva = await db.ReservaMonitor.update(reserva.id, { status: "expirada" }).catch(() => null);
    saida.push(salva ? { ...reserva, ...salva, status: "expirada" } : { ...reserva, status: "expirada" });
  }
  return saida;
}

export async function corrigirPagamentoDuplo(db, reserva) {
  if (!reserva?.id) return reserva;
  if (reserva.status === "confirmada" && reserva.cliente_pago && reserva.monitor_pago) {
    const salva = await db.ReservaMonitor.update(reserva.id, { status: "paga" }).catch(() => null);
    return salva ? { ...reserva, ...salva, status: "paga" } : { ...reserva, status: "paga" };
  }
  return reserva;
}
