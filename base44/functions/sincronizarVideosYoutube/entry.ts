import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { listarTudo } from "../../shared/paginar.js";
import { canalDoHtml, lerCanal, lerFeed, urlFeed } from "../../shared/youtubeFeed.js";

// Traz para a página do criador os vídeos mais recentes do canal de YouTube dele (feed RSS público).
// Chamada ao salvar o perfil (force: true) e ao abrir a página; nesse caso só busca de novo se a
// última busca tem mais de 3 horas. Instagram e TikTok não têm feed público e seguem manuais.
// Uso: { criador_id, force? }

const INTERVALO_MS = 3 * 60 * 60 * 1000;
const NAVEGADOR = { "user-agent": "Mozilla/5.0 (compatible; BoraJogarBSB/1.0; +https://eventosboardgame.com)", "accept-language": "pt-BR,pt;q=0.9" };

async function achar(url: string) {
  const r = await fetch(url, { headers: NAVEGADOR, signal: AbortSignal.timeout(10000) });
  return r.ok ? await r.text() : null;
}

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const { criador_id, force } = (await req.json().catch(() => ({}))) || {};
    if (!criador_id) return Response.json({ error: "criador_id obrigatório" }, { status: 400 });

    const db = base44.asServiceRole.entities;
    const criador = await db.Criador.get(criador_id).catch(() => null);
    if (!criador) return Response.json({ error: "Perfil não encontrado" }, { status: 404 });

    // Forçar a busca é só para o dono do perfil (ou admin); qualquer visitante pode disparar a busca espaçada.
    let forcar = false;
    if (force) {
      const user = await base44.auth.me().catch(() => null);
      forcar = !!user && (user.role === "admin" || user.id === criador.created_by_id);
    }

    const ref = String(criador.youtube || "").trim();
    if (!ref) return Response.json({ novos: 0, motivo: "sem youtube" });

    const ultima = Date.parse(criador.youtube_sync_em || "");
    const mudouCanal = ref !== (criador.youtube_canal_ref || "");
    if (!forcar && !mudouCanal && !Number.isNaN(ultima) && Date.now() - ultima < INTERVALO_MS) {
      return Response.json({ novos: 0, motivo: "recente" });
    }

    // Marca a tentativa antes, para um canal que falha não ser tentado a cada visita.
    const marca = { youtube_sync_em: new Date().toISOString() };

    let channelId = !mudouCanal ? criador.youtube_channel_id : "";
    if (!channelId) {
      const canal = lerCanal(ref);
      if (canal?.channelId) channelId = canal.channelId;
      else if (canal?.handle) {
        const html = await achar(`https://www.youtube.com/@${encodeURIComponent(canal.handle)}`).catch(() => null);
        channelId = (html && canalDoHtml(html)) || "";
      }
    }
    if (!channelId) {
      await db.Criador.update(criador.id, { ...marca, youtube_canal_ref: ref, youtube_channel_id: "" });
      return Response.json({ novos: 0, motivo: "canal não encontrado" });
    }

    const xml = await achar(urlFeed(channelId)).catch(() => null);
    await db.Criador.update(criador.id, { ...marca, youtube_canal_ref: ref, youtube_channel_id: channelId });
    if (!xml) return Response.json({ novos: 0, motivo: "feed indisponível" });

    const feed = lerFeed(xml);
    const existentes = await listarTudo(db.Video, { criador_id: criador.id, platform: "youtube" }, { limit: 200 });
    const jaTem = new Map(existentes.map((v) => [v.video_id, v]));

    let novos = 0;
    for (const v of feed) {
      const atual = jaTem.get(v.video_id);
      if (atual) {
        // Vídeos que já estavam cadastrados na mão ganham a data de publicação, para entrar na ordem certa.
        if (!atual.publicado_em && v.publicado_em) await db.Video.update(atual.id, { publicado_em: v.publicado_em });
        continue;
      }
      await db.Video.create({
        criador_id: criador.id,
        criador_name: criador.name,
        criador_slug: criador.slug || "",
        criador_photo: criador.photo_url || "",
        criador_influencer: !!criador.influencer,
        url: v.url,
        platform: "youtube",
        video_id: v.video_id,
        vertical: v.vertical,
        title: v.title,
        thumb_url: "",
        publicado_em: v.publicado_em,
        origem: "youtube_auto",
        criador_owner_id: criador.created_by_id,
      });
      novos++;
    }
    if (novos > 0) await db.Criador.update(criador.id, { ultimo_video_em: new Date().toISOString() });
    return Response.json({ novos });
  } catch (e) {
    return Response.json({ error: e?.message || "Erro ao buscar vídeos" }, { status: 500 });
  }
}
