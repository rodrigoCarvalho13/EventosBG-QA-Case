import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { apagarContatosDoMonitor, gravarContato, limparContatoNoPerfil } from "../../shared/contatoDb.js";
import { listarTudo } from "../../shared/paginar.js";
import { manterMaisAntiga, reservaAtiva, validarPerfil } from "../../shared/monitores.js";
import { gerarSlugUnico } from "../../shared/slug.ts";

function semContato(monitor) {
  if (!monitor) return monitor;
  const { whatsapp, instagram, email, ...resto } = monitor;
  return resto;
}

async function consolidarDono(db, ownerId, salvo, dados) {
  const aplicar = async (manter) => {
    if (!manter?.id || !salvo?.id || manter.id === salvo.id) return salvo;
    return db.Monitor.update(manter.id, {
      ...dados,
      slug: manter.slug || dados.slug,
      owner_id: ownerId,
      nota_media: Number(manter.nota_media) || 0,
      total_avaliacoes: Number(manter.total_avaliacoes) || 0,
    });
  };
  const todos = await listarTudo(db.Monitor, { owner_id: ownerId }, { sort: "created_date", limit: 20 });
  const escolha = manterMaisAntiga(todos);
  const atual = await aplicar(escolha.manter);
  for (const extra of escolha.duplicatas) {
    await db.Monitor.delete(extra.id).catch(() => null);
  }
  const deNovo = await listarTudo(db.Monitor, { owner_id: ownerId }, { sort: "created_date", limit: 20 });
  const viva = manterMaisAntiga(deNovo);
  for (const extra of viva.duplicatas) {
    await db.Monitor.delete(extra.id).catch(() => null);
  }
  if (!viva.manter) return atual;
  if (viva.manter.id === atual?.id) return atual;
  if (viva.manter.id === salvo?.id) return salvo;
  return viva.manter;
}

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch(() => null);
    if (!user) return Response.json({ error: "Entre na sua conta para cadastrar seu perfil." }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const db = base44.asServiceRole.entities;

    if (body.excluir) {
      const atual = body.id ? await db.Monitor.get(body.id).catch(() => null) : null;
      if (!atual) return Response.json({ error: "Perfil não encontrado." }, { status: 404 });
      const dono = atual.owner_id === user.id || atual.created_by_id === user.id;
      if (!dono && user.role !== "admin") {
        return Response.json({ error: "Só o dono exclui este perfil." }, { status: 403 });
      }
      const reservas = await listarTudo(db.ReservaMonitor, { monitor_id: atual.id }, { limit: 100 });
      if (reservas.some((r) => reservaAtiva(r))) {
        const oculto = await db.Monitor.update(atual.id, { publicado: false });
        return Response.json({ despublicado: true, monitor: semContato(oculto) });
      }
      await apagarContatosDoMonitor(db, atual.id);
      await db.Monitor.delete(atual.id);
      return Response.json({ excluido: true });
    }

    const checagem = validarPerfil(body);
    if (!checagem.ok) return Response.json({ error: checagem.erros[0], erros: checagem.erros }, { status: 400 });

    const meus = await listarTudo(db.Monitor, { owner_id: user.id }, { sort: "created_date", limit: 20 });
    const meu = manterMaisAntiga(meus).manter;

    let atual = null;
    if (body.id) {
      atual = await db.Monitor.get(body.id).catch(() => null);
      if (!atual) return Response.json({ error: "Perfil não encontrado." }, { status: 404 });
      const dono = atual.owner_id === user.id || atual.created_by_id === user.id;
      if (!dono && user.role !== "admin") {
        return Response.json({ error: "Só o dono edita este perfil." }, { status: 403 });
      }
    } else if (meu) {
      atual = meu;
    }

    const ownerId = atual?.owner_id || user.id;
    const dados = {
      ...checagem.perfil,
      owner_id: ownerId,
      nota_media: Number(atual?.nota_media) || 0,
      total_avaliacoes: Number(atual?.total_avaliacoes) || 0,
      slug: atual?.slug || await gerarSlugUnico(db.Monitor, checagem.perfil.name, "monitor"),
    };

    const salvo = atual
      ? await db.Monitor.update(atual.id, dados)
      : await db.Monitor.create(dados);

    const unico = await consolidarDono(db, ownerId, salvo, dados);
    const monitor = unico || salvo;
    await gravarContato(db, monitor, checagem.contato);
    await limparContatoNoPerfil(db, monitor.id);
    return Response.json({ monitor: semContato(monitor) });
  } catch (error) {
    return Response.json({ error: error.message || "Não foi possível salvar o perfil." }, { status: 500 });
  }
}
