import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { listarCodigos, MAX_CODIGOS_POR_ENVIO } from "../../shared/convites.js";

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch(() => null);
    if (!user) return Response.json({ error: "Entre na sua conta." }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    if (!body.evento_id) return Response.json({ error: "Evento não encontrado." }, { status: 404 });
    const db = base44.asServiceRole.entities;
    const evento = await db.Programacao.get(body.evento_id).catch(() => null);
    if (!evento) return Response.json({ error: "Evento não encontrado." }, { status: 404 });
    if (evento.created_by_id !== user.id && user.role !== "admin") {
      return Response.json({ error: "Só o dono do evento cadastra códigos." }, { status: 403 });
    }

    const codigos = listarCodigos(body.codigos);
    if (codigos.length === 0) return Response.json({ error: "Informe ao menos um código (mínimo 3 caracteres)." }, { status: 400 });
    if (codigos.length > MAX_CODIGOS_POR_ENVIO) {
      return Response.json({ error: `Envie até ${MAX_CODIGOS_POR_ENVIO} códigos por vez.` }, { status: 400 });
    }

    // Um código vale uma vez só: não repete em nenhum evento.
    const criados = [];
    const repetidos = [];
    for (const codigo of codigos) {
      const existente = await db.CodigoConvite.filter({ codigo }, { limit: 1 });
      if ((existente.items || []).length > 0) {
        repetidos.push(codigo);
        continue;
      }
      await db.CodigoConvite.create({
        evento_id: evento.id,
        evento_owner_id: evento.created_by_id,
        codigo,
        usado: false,
      });
      criados.push(codigo);
    }
    return Response.json({ ok: true, criados: criados.length, repetidos });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
