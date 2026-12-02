import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { secrets } from 'base44:runtime';

// Perguntas e respostas de eventos e lojas/grupos. Roda no servidor para que
// autor, dono e o selo de "organizador" não possam ser forjados pelo navegador.
// Avisa por notificação no celular (quando houver app) e por e-mail.
async function avisar(base44, userId, { titulo, texto, url, acao }) {
  if (!userId) return;
  const core = base44.asServiceRole.integrations.Core;
  try {
    await core.SendPushNotification({ user_id: userId, title: titulo, content: texto, action_label: acao, action_url: url });
  } catch (_) { /* sem app nativo: segue para o navegador e o e-mail */ }
  // Notificação no navegador (OneSignal), se a pessoa permitiu notificações.
  try {
    const osAppId = secrets.get("ONESIGNAL_APP_ID") || process.env.ONESIGNAL_APP_ID;
    const osKey = secrets.get("ONESIGNAL_REST_API_KEY") || process.env.ONESIGNAL_REST_API_KEY;
    if (osAppId && osKey) {
      await fetch("https://api.onesignal.com/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json; charset=utf-8", Authorization: `Key ${osKey}` },
        body: JSON.stringify({
          app_id: osAppId,
          target_channel: "push",
          headings: { en: titulo, pt: titulo },
          contents: { en: texto, pt: texto },
          url,
          include_aliases: { external_id: [String(userId)] },
        }),
      });
    }
  } catch (_) { /* sem permissão ou sem chave: fica o e-mail */ }
  try {
    const u = await base44.asServiceRole.entities.User.get(userId);
    if (u?.email) {
      await core.SendEmail({
        to: u.email,
        subject: titulo,
        body: `Olá${u.full_name ? ", " + u.full_name : ""}!\n\n${texto}\n\n${acao}: ${url}\n\n— eventosboardgame.com`,
      });
    }
  } catch (_) { /* e-mail não pode impedir a pergunta de ser salva */ }
}

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch(() => null);
    if (!user) return Response.json({ error: "Entre na sua conta para perguntar." }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const texto = String(body.texto || "").trim().slice(0, 2000);
    if (!texto) return Response.json({ error: "Escreva sua pergunta." }, { status: 400 });

    const db = base44.asServiceRole.entities;
    let alvo_tipo = body.alvo_tipo;
    let alvo_id = body.alvo_id;
    let parent_id = null;

    // Resposta: herda o alvo da pergunta e fica sempre num único nível de recuo.
    if (body.parent_id) {
      const pai = await db.Pergunta.get(body.parent_id).catch(() => null);
      if (!pai) return Response.json({ error: "Pergunta não encontrada." }, { status: 404 });
      parent_id = pai.parent_id || pai.id;
      alvo_tipo = pai.alvo_tipo;
      alvo_id = pai.alvo_id;
    }

    let alvo = null;
    if (alvo_tipo === "evento") alvo = await db.Programacao.get(alvo_id).catch(() => null);
    else if (alvo_tipo === "loja") alvo = await db.Loja.get(alvo_id).catch(() => null);
    if (!alvo || alvo.status !== "approved") {
      return Response.json({ error: "Evento ou loja não encontrado." }, { status: 404 });
    }

    const dono = alvo.created_by_id || "";
    const created = await db.Pergunta.create({
      alvo_tipo,
      alvo_id,
      alvo_titulo: alvo_tipo === "evento" ? alvo.title : alvo.name,
      alvo_owner_id: dono,
      loja_id: alvo_tipo === "loja" ? alvo.id : alvo.loja_id || "",
      parent_id: parent_id || "",
      autor_id: user.id,
      autor_nome: user.full_name || String(user.email || "").split("@")[0] || "Participante",
      do_organizador: user.id === dono || user.role === "admin",
      texto,
    });
    const url = `https://eventosboardgame.com/${alvo_tipo === "evento" ? "eventos" : "lojas"}/${alvo.slug || alvo_id}#perguntas-titulo`;
    const nomeAlvo = created.alvo_titulo || "seu evento";
    const trecho = texto.length > 140 ? texto.slice(0, 140) + "…" : texto;
    const avisos = [];
    if (!parent_id) {
      // Pergunta nova: avisa o dono do evento/loja.
      if (dono && dono !== user.id) {
        avisos.push(avisar(base44, dono, { titulo: `Nova pergunta em ${nomeAlvo}`, texto: `${created.autor_nome} perguntou: "${trecho}"`, url, acao: "Responder" }));
      }
      // Admins do site também acompanham as perguntas novas.
      const admins = await db.User.filter({ role: "admin" }).catch(() => []);
      for (const a of (admins?.items || admins || [])) {
        if (a?.id && a.id !== dono && a.id !== user.id) {
          avisos.push(avisar(base44, a.id, { titulo: `Nova pergunta em ${nomeAlvo}`, texto: `${created.autor_nome} perguntou: "${trecho}"`, url, acao: "Ver pergunta" }));
        }
      }
    } else {
      // Resposta: avisa quem fez a pergunta e, se não foi o dono que respondeu, o dono também.
      const pai = await db.Pergunta.get(parent_id).catch(() => null);
      const quemResponde = created.do_organizador ? "O organizador" : created.autor_nome;
      if (pai?.autor_id && pai.autor_id !== user.id) {
        avisos.push(avisar(base44, pai.autor_id, { titulo: `Sua pergunta em ${nomeAlvo} foi respondida`, texto: `${quemResponde} respondeu: "${trecho}"`, url, acao: "Ver resposta" }));
      }
      if (dono && dono !== user.id && dono !== pai?.autor_id) {
        avisos.push(avisar(base44, dono, { titulo: `Nova resposta em ${nomeAlvo}`, texto: `${created.autor_nome} respondeu: "${trecho}"`, url, acao: "Ver conversa" }));
      }
    }
    await Promise.allSettled(avisos);
    return Response.json({ ok: true, pergunta: created });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
