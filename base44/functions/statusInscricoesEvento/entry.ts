import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { getEventoInscricaoStatus } from "../../shared/inscricoes.ts";
import { exigeConvite } from "../../shared/convites.js";

export default async function(req) {
  try {
    const body = await req.json().catch(() => ({}));
    const eventoId = body.evento_id;
    if (!eventoId) {
      return Response.json({ error: "evento_id é obrigatório" }, { status: 400 });
    }
    const base44 = createClientFromRequest(req);
    const status = await getEventoInscricaoStatus(base44, eventoId);
    if (status.notFound) {
      return Response.json({ error: "Evento não encontrado" }, { status: 404 });
    }
    return Response.json({
      count: status.count,
      has_vagas: status.has_vagas,
      vagas: status.vagas,
      full: status.full,
      available: status.available,
      convite_obrigatorio: exigeConvite(status.evento),
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}