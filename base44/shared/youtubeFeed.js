// Vídeos do YouTube sem chave de API: o canal publica um feed RSS público
// (https://www.youtube.com/feeds/videos.xml?channel_id=UC...) com os 15 vídeos mais recentes.

const ID_CANAL = /^UC[\w-]{22}$/;

const decodificar = (t) =>
  String(t ?? "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&amp;/g, "&")
    .trim();

// Aceita @handle, link de canal (/channel/UC..., /@handle) ou o próprio id UC...
// Devolve { channelId } quando já dá para saber o canal, { handle } quando precisa
// abrir a página do canal, ou null.
export function lerCanal(texto) {
  const bruto = String(texto || "").trim();
  if (!bruto) return null;
  if (ID_CANAL.test(bruto)) return { channelId: bruto };
  if (/^https?:\/\//i.test(bruto) || /youtube\.com/i.test(bruto)) {
    try {
      const u = new URL(/^https?:\/\//i.test(bruto) ? bruto : `https://${bruto}`);
      if (!/(^|\.)youtube\.com$/i.test(u.hostname)) return null;
      const partes = u.pathname.split("/").filter(Boolean);
      if (partes[0] === "channel" && ID_CANAL.test(partes[1] || "")) return { channelId: partes[1] };
      if (partes[0]?.startsWith("@")) return { handle: partes[0].slice(1) };
      if (["c", "user"].includes(partes[0]) && partes[1]) return { handle: partes[1] };
    } catch {
      return null;
    }
    return null;
  }
  const handle = bruto.replace(/^@/, "");
  return /^[\w.\-]{3,}$/.test(handle) ? { handle } : null;
}

// Procura o id do canal no HTML da página do canal.
export function canalDoHtml(html) {
  const m =
    /<link rel="canonical" href="https:\/\/www\.youtube\.com\/channel\/(UC[\w-]{22})"/.exec(html) ||
    /"channelId":"(UC[\w-]{22})"/.exec(html) ||
    /"externalId":"(UC[\w-]{22})"/.exec(html);
  return m ? m[1] : null;
}

export const urlFeed = (channelId) => `https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`;

const tag = (bloco, nome) => {
  const m = new RegExp(`<${nome}[^>]*>([\\s\\S]*?)</${nome}>`).exec(bloco);
  return m ? decodificar(m[1]) : "";
};

// Do XML do feed para a lista de vídeos, do mais recente para o mais antigo.
export function lerFeed(xml) {
  const entradas = String(xml || "").match(/<entry>[\s\S]*?<\/entry>/g) || [];
  const videos = [];
  for (const e of entradas) {
    const video_id = tag(e, "yt:videoId");
    if (!/^[\w-]{11}$/.test(video_id)) continue;
    const link = /<link[^>]*rel="alternate"[^>]*href="([^"]+)"/.exec(e)?.[1] || "";
    const vertical = /youtube\.com\/shorts\//.test(link);
    const publicado = tag(e, "published");
    const thumb = /<media:thumbnail[^>]*url="([^"]+)"/.exec(e)?.[1] || "";
    videos.push({
      video_id,
      title: tag(e, "title"),
      vertical,
      url: vertical ? `https://www.youtube.com/shorts/${video_id}` : `https://www.youtube.com/watch?v=${video_id}`,
      publicado_em: Number.isNaN(Date.parse(publicado)) ? "" : new Date(publicado).toISOString(),
      thumb_url: decodificar(thumb),
    });
  }
  return videos.sort((a, b) => b.publicado_em.localeCompare(a.publicado_em));
}
