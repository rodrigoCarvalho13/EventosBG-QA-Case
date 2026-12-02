import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { persistirExpiradas } from "../../shared/expirarReservas.js";
import { listarTudo } from "../../shared/paginar.js";
import { datasNoHorizonte, statusOcupaHorario } from "../../shared/monitores.js";

async function acharMonitor(db, body) {
  if (body.monitor_id) return db.Monitor.get(body.monitor_id).catch(() => null);
  if (body.slug) {
    const page = await db.Monitor.filter({ slug: String(body.slug) }, { limit: 1 });
    return (page.items || [])[0] || null;
  }
  return null;
}

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const body = await req.json().catch(() => ({}));
    const db = base44.asServiceRole.entities;
    const monitor = await acharMonitor(db, body);
    if (!monitor || monitor.publicado === false) {
      return Response.json({ error: "Monitor não encontrado." }, { status: 404 });
    }
    const agora = new Date();
    const datas = new Set(datasNoHorizonte(agora));
    const reservas = await listarTudo(db.ReservaMonitor, { monitor_id: monitor.id }, { sort: "-data", limit: 100 });
    const vigentes = await persistirExpiradas(db, reservas, agora);
    const ocupados = vigentes
      .filter((r) => statusOcupaHorario(r.status) && datas.has(r.data))
      .map((r) => ({ data: r.data, inicio: r.inicio, duracao_horas: r.duracao_horas }));
    return Response.json({ ocupados });
  } catch (error) {
    return Response.json({ error: error.message || "Não foi possível carregar a agenda." }, { status: 500 });
  }
}
