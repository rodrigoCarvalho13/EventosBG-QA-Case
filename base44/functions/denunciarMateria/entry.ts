import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { nomePublico, podeDenunciar } from "../../shared/materias.js";
import { listarTudo } from "../../shared/paginar.js";

const MOTIVOS = new Set(["Conteúdo ofensivo", "Spam", "Informação falsa", "Outro"]);

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch(() => null);
    if (!user) return Response.json({ error: "Entre na sua conta para denunciar." }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const motivo = MOTIVOS.has(body.motivo) ? body.motivo : "";
    if (!motivo) return Response.json({ error: "Escolha o motivo da denúncia." }, { status: 400 });
    const detalhe = String(body.detalhe || "").replace(/\s+/g, " ").trim().slice(0, 500);
    if (!body.materia_id) return Response.json({ error: "Matéria não encontrada." }, { status: 404 });

    const db = base44.asServiceRole.entities;
    const materia = await db.Materia.get(body.materia_id).catch(() => null);
    if (!materia) return Response.json({ error: "Matéria não encontrada." }, { status: 404 });
    if (!podeDenunciar(materia)) return Response.json({ error: "Só dá para denunciar uma matéria publicada." }, { status: 400 });

    const anteriores = await listarTudo(db.DenunciaMateria, { materia_id: materia.id, autor_id: user.id }, { limit: 10 });
    if (anteriores.some((item) => item.status !== "resolvida")) {
      return Response.json({ jaRegistrada: true });
    }

    const denuncia = await db.DenunciaMateria.create({
      materia_id: materia.id,
      materia_slug: materia.slug || "",
      materia_titulo: materia.titulo || "",
      motivo,
      detalhe,
      autor_id: user.id,
      autor_nome: nomePublico(user),
      status: "aberta",
      criada_em: new Date().toISOString(),
    });
    return Response.json({ denuncia });
  } catch (error) {
    return Response.json({ error: error.message || "Não foi possível registrar a denúncia." }, { status: 500 });
  }
}
