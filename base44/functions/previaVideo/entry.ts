// Título e capa de um vídeo do TikTok a partir do link, pelo oEmbed público (sem chave).
// O Instagram só libera isso com um app do Facebook aprovado, então fica de fora.
// A capa do TikTok vem de um link que expira; por isso devolvemos a imagem em si (data URL)
// e o site a guarda no próprio armazenamento.
// Uso: { url }  ->  { title, autor, thumb_data? }

const VIDEO_TIKTOK = /^https:\/\/(www\.)?tiktok\.com\/@[\w.\-]+\/video\/\d+/;
const LIMITE_IMAGEM = 1.5 * 1024 * 1024;

function paraBase64(bytes: Uint8Array) {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

export default async function (req: Request): Promise<Response> {
  try {
    const { url } = (await req.json().catch(() => ({}))) || {};
    if (typeof url !== "string" || !VIDEO_TIKTOK.test(url)) {
      return Response.json({ error: "Link do TikTok inválido" }, { status: 400 });
    }
    const r = await fetch(`https://www.tiktok.com/oembed?url=${encodeURIComponent(url)}`, { signal: AbortSignal.timeout(8000) });
    if (!r.ok) return Response.json({ title: "", autor: "" });
    const dados = await r.json();
    const resposta: Record<string, string> = {
      title: String(dados.title || "").slice(0, 100),
      autor: String(dados.author_name || ""),
    };
    const thumb = String(dados.thumbnail_url || "");
    if (/^https:\/\//.test(thumb)) {
      try {
        const img = await fetch(thumb, { signal: AbortSignal.timeout(8000) });
        const tipo = img.headers.get("content-type") || "";
        if (img.ok && tipo.startsWith("image/")) {
          const bytes = new Uint8Array(await img.arrayBuffer());
          if (bytes.length <= LIMITE_IMAGEM) resposta.thumb_data = `data:${tipo.split(";")[0]};base64,${paraBase64(bytes)}`;
        }
      } catch {
        // sem capa: a pessoa pode enviar a dela
      }
    }
    return Response.json(resposta);
  } catch (e) {
    return Response.json({ error: e?.message || "Erro ao ler o vídeo" }, { status: 500 });
  }
}
