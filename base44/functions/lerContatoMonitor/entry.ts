import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { gravarContato, limparContatoNoPerfil } from "../../shared/contatoDb.js";
import { contatoVisivel, podeVerContato, TEXTO_CONTATO_APOS_CONFIRMACAO } from "../../shared/contatoMonitor.js";
import { listarTudo } from "../../shared/paginar.js";

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch(() => null);
    if (!user) return Response.json({ error: "Entre na sua conta." }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const db = base44.asServiceRole.entities;
    const monitor = body.monitor_id ? await db.Monitor.get(body.monitor_id).catch(() => null) : null;
    if (!monitor) return Response.json({ error: "Monitor não encontrado." }, { status: 404 });

    const reserva = body.reserva_id ? await db.ReservaMonitor.get(body.reserva_id).catch(() => null) : null;
    if (!podeVerContato({ user, monitor, reserva })) {
      return Response.json({ error: TEXTO_CONTATO_APOS_CONFIRMACAO }, { status: 403 });
    }

    const lista = await listarTudo(db.ContatoMonitor, { monitor_id: monitor.id }, { limit: 5 }).catch(() => []);
    let registro = lista[0] || null;
    const legado = contatoVisivel(monitor);
    if (!registro && (legado.whatsapp || legado.instagram || legado.email)) {
      registro = await gravarContato(db, monitor, legado);
      await limparContatoNoPerfil(db, monitor.id);
    }

    return Response.json({ contato: contatoVisivel(registro) });
  } catch (error) {
    return Response.json({ error: error.message || "Não foi possível carregar o contato." }, { status: 500 });
  }
}
