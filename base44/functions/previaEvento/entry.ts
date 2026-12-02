import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';

// Página de prévia para compartilhar um evento. Os robôs do WhatsApp, Facebook, Telegram e X não
// rodam JavaScript e só leem o HTML que o servidor devolve; o site é uma SPA e entrega sempre as
// mesmas tags. Esta função devolve as tags Open Graph do evento (título, descrição e cartaz) e
// leva quem é gente para a página de verdade.
// Uso: /functions/previaEvento?slug=festival-do-pastel (ou ?id=<id do evento>)

const SITE = "https://eventosboardgame.com";
const IMAGEM_PADRAO = `${SITE}/og-image.jpg`;
const DIAS: Record<string, string> = {
  domingo: "todo domingo", segunda: "toda segunda", terca: "toda terça",
  quarta: "toda quarta", quinta: "toda quinta", sexta: "toda sexta", sabado: "todo sábado",
};

const esc = (t: unknown) =>
  String(t ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const limpar = (t: unknown) => String(t ?? "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const https = (u: unknown) => (typeof u === "string" && /^https:\/\//.test(u) ? u : "");
const br = (iso?: string) => {
  const p = String(iso || "").split("-");
  return p.length === 3 ? `${p[2]}/${p[1]}/${p[0]}` : "";
};

function cortar(texto: string, max: number) {
  if (texto.length <= max) return texto;
  const corte = texto.slice(0, max - 1);
  const i = corte.lastIndexOf(" ");
  return `${(i > max * 0.6 ? corte.slice(0, i) : corte).replace(/[\s,.;:–-]+$/, "")}…`;
}

function html(corpo: string, status = 200) {
  return new Response(corpo, {
    status,
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=300" },
  });
}

function pagina({ titulo, descricao, imagem, alt, destino, padrao }: Record<string, string> & { padrao?: boolean }) {
  return html(`<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<title>${esc(titulo)}</title>
<meta name="description" content="${esc(descricao)}">
<meta name="robots" content="noindex">
<link rel="canonical" href="${esc(destino)}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="eventosboardgame.com">
<meta property="og:locale" content="pt_BR">
<meta property="og:url" content="${esc(destino)}">
<meta property="og:title" content="${esc(titulo)}">
<meta property="og:description" content="${esc(descricao)}">
<meta property="og:image" content="${esc(imagem)}">
<meta property="og:image:secure_url" content="${esc(imagem)}">
<meta property="og:image:alt" content="${esc(alt)}">
${padrao ? `<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
` : ""}<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(titulo)}">
<meta name="twitter:description" content="${esc(descricao)}">
<meta name="twitter:image" content="${esc(imagem)}">
<meta http-equiv="refresh" content="0;url=${esc(destino)}">
<script>location.replace(${JSON.stringify(destino)});</script>
</head>
<body><p><a href="${esc(destino)}">${esc(titulo)}</a></p></body>
</html>`);
}

export default async function (req: Request) {
  try {
    const url = new URL(req.url);
    const slug = (url.searchParams.get("slug") || "").trim();
    const id = (url.searchParams.get("id") || "").trim();
    const generica = () => pagina({
      titulo: "Eventos de board game no DF | eventosboardgame.com",
      descricao: "Agenda de eventos de board game no DF: encontros semanais, campeonatos e feiras.",
      imagem: IMAGEM_PADRAO, alt: "eventosboardgame.com", destino: `${SITE}/eventos`, padrao: "1",
    } as any);
    if (!slug && !id) return generica();

    const base44 = createClientFromRequest(req);
    const db = base44.asServiceRole.entities;
    let evento: any = null;
    if (slug) evento = ((await db.Programacao.filter({ slug }, { limit: 1 })).items || [])[0] || null;
    if (!evento && (id || slug)) evento = await db.Programacao.get(id || slug).catch(() => null);
    if (!evento || evento.status !== "approved") return generica();

    let imagem = https(evento.photo_url) || https((evento.gallery || []).find((g: unknown) => https(g)));
    if (!imagem && evento.loja_id) {
      const loja = await db.Loja.get(evento.loja_id).catch(() => null);
      imagem = https(loja?.photo_url);
    }

    const nome = limpar(evento.title);
    const hora = evento.start_time ? `, ${evento.start_time}` : "";
    const quando = evento.recurrence_type === "fixa" && DIAS[evento.day_of_week]
      ? `${DIAS[evento.day_of_week]}${hora}`
      : evento.event_date ? `${br(evento.event_date)}${hora}` : "";
    const local = [evento.location_name || evento.loja_name, evento.neighborhood].filter(Boolean).join(", ");
    const sobre = limpar(evento.description);
    const descricao = cortar(
      [quando, local, sobre].filter(Boolean).join(" · ") || "Veja horário, local e como participar.",
      200,
    );

    return pagina({
      titulo: nome,
      descricao,
      imagem: imagem || IMAGEM_PADRAO,
      alt: imagem ? `Cartaz de ${nome}` : "eventosboardgame.com",
      destino: `${SITE}/eventos/${evento.slug || evento.id}`,
      padrao: imagem ? "" : "1",
    } as any);
  } catch (error) {
    return Response.redirect(`${SITE}/eventos`, 302);
  }
}
