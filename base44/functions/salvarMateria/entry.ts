import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { excedeuLimiteDiario, nomePublico, podeEditarMateria, podeRepublicar, validarMateria } from "../../shared/materias.js";
import { listarTudo } from "../../shared/paginar.js";
import { gerarSlugUnico } from "../../shared/slug.ts";

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch(() => null);
    if (!user) return Response.json({ error: "Entre na sua conta para escrever uma matéria." }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const db = base44.asServiceRole.entities;

    if (body.excluir) {
      if (!body.id) return Response.json({ error: "Matéria não encontrada." }, { status: 404 });
      const atual = await db.Materia.get(body.id).catch(() => null);
      if (!atual || atual.excluida === true) return Response.json({ error: "Matéria não encontrada." }, { status: 404 });
      if (!podeEditarMateria(atual, user)) return Response.json({ error: "Só quem escreveu (ou a administração) pode excluir esta matéria." }, { status: 403 });
      // O registro fica, com a data de criação, para a cota diária valer mesmo depois de excluir.
      await db.Materia.update(atual.id, { excluida: true, publicada: false });
      return Response.json({ excluido: true });
    }

    if (body.ocultar) {
      if (user.role !== "admin") return Response.json({ error: "Só a administração oculta uma matéria." }, { status: 403 });
      if (!body.id) return Response.json({ error: "Matéria não encontrada." }, { status: 404 });
      const atual = await db.Materia.get(body.id).catch(() => null);
      if (!atual || atual.excluida === true) return Response.json({ error: "Matéria não encontrada." }, { status: 404 });
      const materia = await db.Materia.update(atual.id, { status: "oculta", publicada: false, oculta_admin: true });
      return Response.json({ materia });
    }

    const checagem = validarMateria(body);
    if (!checagem.ok) return Response.json({ error: checagem.erros[0], erros: checagem.erros }, { status: 400 });

    let atual = null;
    if (body.id) {
      atual = await db.Materia.get(body.id).catch(() => null);
      if (!atual || atual.excluida === true) return Response.json({ error: "Matéria não encontrada." }, { status: 404 });
      if (!podeEditarMateria(atual, user)) return Response.json({ error: "Só quem escreveu (ou a administração) pode editar esta matéria." }, { status: 403 });
      if (!podeRepublicar(atual, user, checagem.materia.status)) {
        return Response.json({ error: "A moderação ocultou esta matéria. Só a administração pode publicar de novo." }, { status: 403 });
      }
    } else {
      const minhas = await listarTudo(db.Materia, { owner_id: user.id }, { sort: "-created_date", limit: 30 });
      if (excedeuLimiteDiario(minhas)) {
        return Response.json({ error: "Você já escreveu 5 matérias hoje. Amanhã dá para publicar de novo." }, { status: 429 });
      }
    }

    const publicada = checagem.materia.status === "publicada";
    let ocultaAdmin = atual?.oculta_admin === true;
    if (user.role === "admin") {
      if (checagem.materia.status === "oculta") ocultaAdmin = true;
      if (checagem.materia.status === "publicada") ocultaAdmin = false;
    }
    const nome = atual?.autor_nome || nomePublico(user);
    const slug = atual?.slug || await gerarSlugUnico(db.Materia, checagem.materia.titulo, "materia");
    const dados = {
      ...checagem.materia,
      slug,
      owner_id: atual?.owner_id || user.id,
      autor_nome: nome,
      autor: nome,
      publicada,
      publicada_em: publicada ? (atual?.publicada_em || new Date().toISOString()) : (atual?.publicada_em || ""),
      criada_em: atual?.criada_em || atual?.created_date || new Date().toISOString(),
      excluida: false,
      oculta_admin: ocultaAdmin,
    };

    const materia = atual
      ? await db.Materia.update(atual.id, dados)
      : await db.Materia.create(dados);
    return Response.json({ materia });
  } catch (error) {
    return Response.json({ error: error.message || "Não foi possível salvar a matéria." }, { status: 500 });
  }
}
