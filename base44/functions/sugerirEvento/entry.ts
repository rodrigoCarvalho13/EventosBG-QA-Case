import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { gerarSlugUnico } from "../../shared/slug.ts";

// Sugestões de visitantes (sem conta). Roda no servidor para garantir que
// toda sugestão entra como "pending", seja qual for o payload enviado.
const CAMPOS = [
  "title", "description", "photo_url", "gallery", "loja_id", "loja_name",
  "location_name", "address", "estado", "cidade", "neighborhood", "latitude", "longitude",
  "recurrence_type", "day_of_week", "event_date", "event_end_date", "start_time", "end_time",
  "contact", "instagram", "website", "email", "tags", "has_vagas", "vagas",
  "publico", "entrada", "valor", "alimentacao",
  "suggested_by_name", "suggested_by_email",
];

export default async function(req) {
  try {
    const body = await req.json().catch(() => ({}));
    const data = {};
    for (const k of CAMPOS) if (body[k] !== undefined) data[k] = body[k];
    if (!String(data.title || "").trim()) {
      return Response.json({ error: "Informe o título do evento." }, { status: 400 });
    }
    if (!String(data.suggested_by_name || "").trim() || !String(data.suggested_by_email || "").trim()) {
      return Response.json({ error: "Informe seu nome e e-mail." }, { status: 400 });
    }
    const base44 = createClientFromRequest(req);
    const Programacao = base44.asServiceRole.entities.Programacao;
    const slug = await gerarSlugUnico(Programacao, data.title, "evento");
    const created = await Programacao.create({ ...data, slug, status: "pending" });
    return Response.json({ ok: true, id: created.id });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
