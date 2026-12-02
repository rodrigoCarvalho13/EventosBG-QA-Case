const STATUS = new Set(["rascunho", "publicada", "oculta"]);
const LIMITE_CORPO = 40000;
const LIMITE_GALERIA = 30;
const LIMITE_TAGS = 8;
const LIMITE_TEXTO_PUBLICAR = 20;
export const LIMITE_MATERIAS_DIA = 5;

const TAGS = new Set(["p", "br", "strong", "b", "em", "i", "u", "h2", "h3", "ul", "ol", "li", "blockquote", "a", "span"]);
const VAZIAS = new Set(["br"]);
const CLASSE_OK = /^ql-(?:align-(?:center|right|justify)|size-(?:small|large|huge))$/;

function texto(valor, max) {
  return String(valor || "").replace(/\s+/g, " ").trim().slice(0, max);
}

function urlHttp(valor) {
  const url = String(valor || "").trim();
  if (!url) return "";
  if (!/^https?:\/\//i.test(url)) return "";
  return url.slice(0, 2000);
}

function dataIso(valor) {
  const dia = String(valor || "").slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(dia) ? dia : "";
}

// Mantém entidades já válidas (&nbsp;, &eacute;, &#160;): o editor grava espaços como &nbsp;
// e escapar o "&" de novo faria o texto aparecer como "&amp;nbsp;" na matéria publicada.
function escapar(valor) {
  return String(valor || "")
    .replace(/&(?!(?:#\d{1,7}|#x[0-9a-f]{1,6}|[a-z][a-z0-9]{1,31});)/gi, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Matérias salvas antes da correção do escape guardaram "&amp;nbsp;" no lugar de "&nbsp;".
export function repararEntidades(html) {
  const re = /&amp;(nbsp|[a-z]+acute|[a-z]+grave|[a-z]+circ|[a-z]+tilde|[a-z]+cedil|ccedil|amp|lt|gt|quot);/gi;
  let atual = String(html || "");
  // Matéria editada e salva várias vezes pode ter o escape repetido (&amp;amp;nbsp;).
  for (let i = 0; i < 5 && re.test(atual); i++) atual = atual.replace(re, "&$1;");
  return espacosQuebraveis(atual);
}

// Texto colado com todos os espaços como &nbsp; não quebra linha e abre scroll lateral.
// Um espaço isolado vira espaço comum; em sequência, o primeiro fica comum e os demais seguem &nbsp;.
function espacosQuebraveis(html) {
  return html.replace(/[ \t]*(?:&nbsp;[ \t]*)+/gi, (trecho) => {
    const total = trecho.replace(/&nbsp;/gi, " ").length;
    return total <= 1 ? " " : ` ${"&nbsp;".repeat(total - 1)}`;
  });
}

function corValida(valor) {
  const v = String(valor || "").trim();
  if (/^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(v)) return v;
  const rgb = v.match(/^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})(?:\s*,\s*(0|1|0?\.\d+))?\s*\)$/i);
  if (!rgb) return "";
  if ([rgb[1], rgb[2], rgb[3]].some((n) => Number(n) > 255)) return "";
  return v.replace(/\s+/g, "");
}

export function filtrarEstilo(estilo) {
  const partes = [];
  for (const decl of String(estilo || "").split(";")) {
    const idx = decl.indexOf(":");
    if (idx < 0) continue;
    const prop = decl.slice(0, idx).trim().toLowerCase();
    const bruto = decl.slice(idx + 1).trim();
    const valor = bruto.toLowerCase();
    if (prop === "text-align" && /^(left|center|right|justify)$/.test(valor)) partes.push(`text-align: ${valor}`);
    else if (prop === "color") {
      const cor = corValida(bruto);
      if (cor) partes.push(`color: ${cor}`);
    } else if (prop === "font-size" && /^(0\.75em|1\.25em|1\.75em|2\.25em)$/.test(valor)) partes.push(`font-size: ${valor}`);
  }
  return partes.join("; ");
}

function hrefSeguro(valor) {
  const limpo = String(valor || "")
    .replace(/&colon;/gi, ":")
    .replace(/&#0*58;|&#x0*3a;/gi, ":")
    .replace(/[\u0000-\u001F\s]+/g, "");
  if (/^(javascript|data|vbscript):/i.test(limpo)) return "";
  if (/^https?:\/\//i.test(limpo)) return limpo.slice(0, 2000);
  if (/^mailto:[^<>\s]+$/i.test(limpo)) return limpo.slice(0, 2000);
  return "";
}

function classesOk(bruto) {
  return String(bruto || "").split(/\s+/).filter((item) => CLASSE_OK.test(item));
}

function lerAtributo(resto, nome) {
  const re = new RegExp(`\\b${nome}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'=<>]+))`, "i");
  const m = resto.match(re);
  return m ? (m[1] ?? m[2] ?? m[3] ?? "") : "";
}

export function textoPlano(html) {
  return String(html || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ")
    .trim();
}

// Lista fechada de tags, classes do editor e estilos. O que ficar de fora vira texto.
export function sanitizarHtml(entrada) {
  let html = repararEntidades(entrada).slice(0, LIMITE_CORPO);
  html = html.replace(/<!--[\s\S]*?-->/g, "");
  html = html.replace(/<\s*(script|style|iframe|object|embed|svg|math|form|link|meta)\b[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, "");
  let i = 0;
  let out = "";
  const pilha = [];
  while (i < html.length && out.length < LIMITE_CORPO) {
    if (html[i] !== "<") {
      const prox = html.indexOf("<", i);
      const pedaco = prox === -1 ? html.slice(i) : html.slice(i, prox);
      out += escapar(pedaco);
      i = prox === -1 ? html.length : prox;
      continue;
    }
    const fim = html.indexOf(">", i);
    if (fim === -1) break;
    const tag = html.slice(i, fim + 1);
    i = fim + 1;
    const m = tag.match(/^<\s*(\/?)\s*([a-zA-Z0-9]+)/);
    if (!m) continue;
    const fecha = m[1] === "/";
    const nome = m[2].toLowerCase();
    if (!TAGS.has(nome)) continue;
    if (fecha) {
      const pos = pilha.lastIndexOf(nome);
      if (pos === -1) continue;
      while (pilha.length > pos) {
        out += `</${pilha.pop()}>`;
      }
      continue;
    }
    if (VAZIAS.has(nome)) {
      out += "<br>";
      continue;
    }
    const resto = tag.slice(tag.indexOf(nome) + nome.length);
    const attrs = [];
    const classes = classesOk(lerAtributo(resto, "class"));
    if (classes.length) attrs.push(`class="${classes.join(" ")}"`);
    const estilo = filtrarEstilo(lerAtributo(resto, "style"));
    if (estilo) attrs.push(`style="${estilo}"`);
    if (nome === "li") {
      const tipo = lerAtributo(resto, "data-list").toLowerCase();
      if (tipo === "bullet" || tipo === "ordered") attrs.push(`data-list="${tipo}"`);
    }
    if (nome === "a") {
      const href = hrefSeguro(lerAtributo(resto, "href"));
      if (!href) continue;
      attrs.push(`href="${escapar(href)}"`);
      if (/^https?:/i.test(href)) {
        attrs.push('target="_blank"');
        attrs.push('rel="noopener noreferrer nofollow"');
      }
    }
    pilha.push(nome);
    out += `<${nome}${attrs.length ? ` ${attrs.join(" ")}` : ""}>`;
  }
  while (pilha.length) out += `</${pilha.pop()}>`;
  return out.trim().slice(0, LIMITE_CORPO);
}

export function normalizarTags(valor) {
  const lista = Array.isArray(valor) ? valor : String(valor || "").split(",");
  const vistas = new Set();
  const tags = [];
  for (const item of lista) {
    const tag = texto(item, 32);
    const chave = tag.toLocaleLowerCase("pt-BR");
    if (!tag || vistas.has(chave)) continue;
    vistas.add(chave);
    tags.push(tag);
    if (tags.length >= LIMITE_TAGS) break;
  }
  return tags;
}

export function normalizarGaleria(valor) {
  if (!Array.isArray(valor)) return [];
  const fotos = [];
  for (const item of valor) {
    const url = urlHttp(typeof item === "string" ? item : item?.url);
    if (!url) continue;
    fotos.push({
      url,
      legenda: texto(typeof item === "string" ? "" : item?.legenda, 180),
      capa: typeof item === "object" && item?.capa === true,
    });
    if (fotos.length >= LIMITE_GALERIA) break;
  }
  if (!fotos.length) return fotos;
  const marcada = fotos.findIndex((foto) => foto.capa);
  const capa = marcada >= 0 ? marcada : 0;
  return fotos.map((foto, indice) => ({ ...foto, capa: indice === capa }));
}

export function capaDaGaleria(galeria) {
  const fotos = Array.isArray(galeria) ? galeria : [];
  return fotos.find((foto) => foto?.capa && foto.url)?.url || fotos.find((foto) => foto?.url)?.url || "";
}

export function nomePublico(usuario) {
  const bruto = String(usuario?.full_name || usuario?.name || "").replace(/\s+/g, " ").trim();
  const partes = bruto.split(" ").filter(Boolean);
  if (!partes.length) return "Autor";
  const primeiro = partes[0].slice(0, 40);
  if (partes.length === 1) return primeiro;
  const inicial = partes[partes.length - 1].replace(/[^\p{L}]/gu, "").charAt(0);
  return inicial ? `${primeiro} ${inicial.toLocaleUpperCase("pt-BR")}.` : primeiro;
}

export function diaEmBrasilia(data = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(data);
}

export function excedeuLimiteDiario(registros, agora = new Date(), limite = LIMITE_MATERIAS_DIA) {
  const dia = diaEmBrasilia(agora);
  const total = (registros || []).filter((item) => {
    const marca = String(item?.criada_em || item?.created_date || "");
    if (!marca) return false;
    const quando = new Date(marca);
    if (Number.isNaN(quando.getTime())) return marca.slice(0, 10) === dia;
    return diaEmBrasilia(quando) === dia;
  }).length;
  return total >= limite;
}

export function podeEditarMateria(materia, usuario) {
  if (!materia || !usuario?.id || materia.excluida === true) return false;
  if (usuario.role === "admin") return true;
  return materia.owner_id === usuario.id;
}

// Autor não republica matéria oculta, nem depois de salvar como rascunho se a moderação travou.
export function podeRepublicar(atual, usuario, status) {
  if (!atual || usuario?.role === "admin" || status !== "publicada") return true;
  return atual.status !== "oculta" && atual.oculta_admin !== true;
}

export function podeDenunciar(materia) {
  return materiaPublicada(materia);
}

export function materiaExcluida(materia) {
  return materia?.excluida === true;
}

export function validarMateria(body = {}) {
  const erros = [];
  const titulo = texto(body.titulo, 140);
  if (titulo.length < 3) erros.push("Dê um título com pelo menos 3 caracteres.");
  const subtitulo = texto(body.subtitulo, 300);
  const corpo = sanitizarHtml(body.corpo);
  const status = STATUS.has(body.status) ? body.status : "rascunho";
  const galeriaBruta = Array.isArray(body.galeria) ? body.galeria : [];
  if (galeriaBruta.length > LIMITE_GALERIA) erros.push(`A galeria aceita no máximo ${LIMITE_GALERIA} fotos.`);
  if (galeriaBruta.some((item) => String(typeof item === "string" ? item : item?.url || "").trim() && !urlHttp(typeof item === "string" ? item : item?.url))) {
    erros.push("Cada foto da galeria precisa ser um endereço válido.");
  }
  const galeria = normalizarGaleria(galeriaBruta);
  if (status === "publicada") {
    if (subtitulo.length < 10) erros.push("Escreva um resumo antes de publicar.");
    if (textoPlano(corpo).length < LIMITE_TEXTO_PUBLICAR) erros.push("O texto da matéria está curto demais para publicar.");
  }
  return {
    ok: erros.length === 0,
    erros,
    materia: {
      titulo,
      subtitulo,
      corpo,
      capa_url: capaDaGaleria(galeria),
      galeria,
      evento_id: texto(body.evento_id, 80),
      evento_slug: texto(body.evento_slug, 80),
      evento_titulo: texto(body.evento_titulo, 160),
      data_evento: dataIso(body.data_evento),
      estado: /^[A-Za-z]{2}$/.test(String(body.estado || "").trim()) ? String(body.estado).trim().toUpperCase() : "DF",
      cidade: texto(body.cidade, 80),
      tags: normalizarTags(body.tags),
      status,
    },
  };
}

export function ordenarMaterias(lista) {
  return [...(lista || [])].sort((a, b) => {
    const da = String(a?.publicada_em || a?.data_evento || a?.criada_em || "");
    const db = String(b?.publicada_em || b?.data_evento || b?.criada_em || "");
    return db.localeCompare(da);
  });
}

export function materiaPublicada(materia) {
  return !!materia && materia.excluida !== true && materia.status === "publicada" && materia.publicada !== false;
}

export function materiasRelacionadas(lista, atual, limite = 3) {
  const tags = new Set((atual?.tags || []).map((tag) => String(tag).toLocaleLowerCase("pt-BR")));
  const cidade = String(atual?.cidade || "").toLocaleLowerCase("pt-BR");
  const outras = ordenarMaterias((lista || []).filter((item) => item && item.slug !== atual?.slug && item.id !== atual?.id && materiaPublicada(item)));
  const pontos = (item) => {
    const tag = (item.tags || []).some((nome) => tags.has(String(nome).toLocaleLowerCase("pt-BR"))) ? 2 : 0;
    const mesma = cidade && String(item.cidade || "").toLocaleLowerCase("pt-BR") === cidade ? 1 : 0;
    return tag + mesma;
  };
  const escolhidas = outras.filter((item) => pontos(item) > 0).sort((a, b) => pontos(b) - pontos(a));
  const resultado = escolhidas.slice(0, limite);
  for (const item of outras) {
    if (resultado.length >= limite) break;
    if (!resultado.includes(item)) resultado.push(item);
  }
  return resultado.slice(0, limite);
}

export function formatarDataLonga(iso) {
  const dia = String(iso || "").slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dia)) return "";
  const [ano, mes, diaNum] = dia.split("-").map(Number);
  return new Date(ano, mes - 1, diaNum).toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" });
}

export function dataVisivel(materia) {
  return materia?.data_evento || String(materia?.publicada_em || "").slice(0, 10);
}

export const materiaPath = (materia) => `/materias/${materia?.slug || materia?.id || ""}`;

export const CAMPOS_MATERIA_LISTA = [
  "titulo", "slug", "subtitulo", "capa_url", "data_evento", "estado", "cidade", "autor", "autor_nome", "tags",
  "status", "publicada", "publicada_em", "evento_id", "evento_slug", "evento_titulo", "owner_id",
  "excluida", "oculta_admin",
];

export const CAMPOS_MATERIA = [...CAMPOS_MATERIA_LISTA, "corpo", "galeria", "criada_em"];

export const TAGS_HTML = [...TAGS];
