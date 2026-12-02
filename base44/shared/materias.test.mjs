import assert from "node:assert/strict";
import test from "node:test";
import {
  excedeuLimiteDiario,
  formatarDataLonga,
  materiaPublicada,
  materiasRelacionadas,
  nomePublico,
  podeDenunciar,
  podeRepublicar,
  normalizarGaleria,
  normalizarTags,
  sanitizarHtml,
  textoPlano,
  validarMateria,
} from "./materias.js";

const base = {
  titulo: "Noite de Azul no Plano",
  subtitulo: "Como foi a mesa aberta de sábado na Asa Sul.",
  corpo: "O salão encheu antes das sete.\n\n## A mesa principal\n\nAzul fechou a noite.",
  capa_url: "https://eventosboardgame.com/capa.jpg",
  galeria: [{ url: "https://eventosboardgame.com/foto.jpg", legenda: "Mesa final" }],
  cidade: "Brasília",
  autor: "Ana Mesa",
  tags: ["Azul", "azul", " Asa Sul "],
  status: "publicada",
  data_evento: "2026-03-14",
};

test("publicar exige título, resumo e texto", () => {
  const ok = validarMateria(base);
  assert.equal(ok.ok, true);
  assert.equal(ok.materia.status, "publicada");
  assert.deepEqual(ok.materia.tags, ["Azul", "Asa Sul"]);
  assert.equal(ok.materia.galeria[0].legenda, "Mesa final");

  const curto = validarMateria({ ...base, subtitulo: "curto", corpo: "oi" });
  assert.equal(curto.ok, false);
  assert.ok(curto.erros.length >= 2);

  const rascunho = validarMateria({ titulo: "Rascunho da feira", status: "rascunho" });
  assert.equal(rascunho.ok, true);
  assert.equal(rascunho.materia.status, "rascunho");
  assert.equal(rascunho.materia.corpo, "");
});

test("rejeita foto sem endereço http e ignora capa solta", () => {
  const capa = validarMateria({ ...base, capa_url: "javascript:alert(1)" });
  assert.equal(capa.ok, true);
  assert.equal(capa.materia.capa_url, "https://eventosboardgame.com/foto.jpg");
  const foto = validarMateria({ ...base, galeria: [{ url: "/local.jpg", legenda: "x" }] });
  assert.equal(foto.ok, false);
  assert.deepEqual(normalizarGaleria([{ url: "https://ok.test/a.jpg" }, { url: "nota" }]), [
    { url: "https://ok.test/a.jpg", legenda: "", capa: true },
  ]);
});

test("tags repetidas e galeria longa são cortadas", () => {
  const tags = normalizarTags(["Um", "um", "Dois", "", "Três", "Quatro", "Cinco", "Seis", "Sete", "Oito", "Nove"]);
  assert.equal(tags.length, 8);
  assert.deepEqual(tags.slice(0, 2), ["Um", "Dois"]);
  const fotos = normalizarGaleria(Array.from({ length: 40 }, (_, i) => ({ url: `https://ok.test/${i}.jpg`, legenda: "f" })));
  assert.equal(fotos.length, 30);
  assert.equal(fotos[0].capa, true);
  assert.equal(fotos.filter((foto) => foto.capa).length, 1);
});

test("relacionadas preferem a mesma tag e a mesma cidade", () => {
  const atual = { id: "1", slug: "noite", tags: ["Azul"], cidade: "Brasília", status: "publicada", publicada: true };
  const lista = [
    atual,
    { id: "2", slug: "outra", tags: ["Azul"], cidade: "São Paulo", status: "publicada", publicada: true, publicada_em: "2026-02-01" },
    { id: "3", slug: "cidade", tags: ["Party"], cidade: "Brasília", status: "publicada", publicada: true, publicada_em: "2026-03-01" },
    { id: "4", slug: "longe", tags: ["Party"], cidade: "Recife", status: "publicada", publicada: true, publicada_em: "2026-04-01" },
    { id: "5", slug: "rascunho", tags: ["Azul"], cidade: "Brasília", status: "rascunho", publicada: false },
  ];
  const relacionadas = materiasRelacionadas(lista, atual, 3);
  assert.deepEqual(relacionadas.map((item) => item.slug), ["outra", "cidade", "longe"]);
  assert.equal(materiaPublicada(lista[4]), false);
  assert.equal(formatarDataLonga("2026-03-14"), "14 de março de 2026");
  assert.equal(formatarDataLonga("14/03"), "");
});

test("a miniatura é a foto marcada, e o HTML perigoso sai do texto", () => {
  const galeria = normalizarGaleria([
    { url: "https://ok.test/a.jpg", capa: false },
    { url: "https://ok.test/b.jpg", capa: true, legenda: "Mesa" },
  ]);
  const salva = validarMateria({ ...base, corpo: "<p>O salão encheu antes das sete e a mesa ficou cheia.</p>", galeria });
  assert.equal(salva.ok, true);
  assert.equal(salva.materia.capa_url, "https://ok.test/b.jpg");
  assert.equal(salva.materia.galeria[0].capa, false);

  const sujo = sanitizarHtml(`<p onclick="alert(1)">Oi</p><script>alert(1)</script><a href="javascript:alert(1)">x</a><a href="https://evil.test/a">fora</a><iframe src="https://evil.test"></iframe>`);
  assert.equal(sujo.includes("script"), false);
  assert.equal(sujo.includes("onclick"), false);
  assert.equal(sujo.includes("javascript:"), false);
  assert.equal(sujo.includes("iframe"), false);
  assert.match(sujo, /href="https:\/\/evil\.test\/a"/);
  assert.match(sujo, /rel="noopener noreferrer nofollow"/);
  assert.match(sujo, /target="_blank"/);
  const lista = sanitizarHtml('<ol><li data-list="bullet"><span class="ql-ui" contenteditable="false"></span>Item</li><li data-list="ordered" onclick="x">Dois</li><li data-list="checked">Não</li></ol>');
  assert.match(lista, /data-list="bullet"/);
  assert.match(lista, /data-list="ordered"/);
  assert.equal(lista.includes("contenteditable"), false);
  assert.equal(lista.includes("checked"), false);
  assert.equal(textoPlano("<p><br></p>"), "");
  assert.equal(materiaPublicada({ status: "oculta", publicada: false }), false);
});

test("nome público e limite diário", () => {
  assert.equal(nomePublico({ full_name: "Felipe Viana Prado" }), "Felipe P.");
  assert.equal(nomePublico({ full_name: "Ana" }), "Ana");
  assert.equal(nomePublico({}), "Autor");
  const agora = new Date("2026-10-16T15:00:00-03:00");
  const registros = Array.from({ length: 5 }, () => ({ criada_em: "2026-10-16T12:00:00-03:00" }));
  assert.equal(excedeuLimiteDiario(registros, agora), true);
  assert.equal(excedeuLimiteDiario(registros.slice(0, 4), agora), false);
  assert.equal(excedeuLimiteDiario([{ criada_em: "2026-10-15T12:00:00-03:00" }], agora), false);
  const apagadas = Array.from({ length: 5 }, () => ({ criada_em: "2026-10-16T10:00:00-03:00", excluida: true }));
  assert.equal(excedeuLimiteDiario(apagadas, agora), true);
});

test("autor não republica matéria oculta pela moderação", () => {
  const autor = { id: "1", role: "user" };
  const admin = { id: "2", role: "admin" };
  assert.equal(podeRepublicar({ status: "oculta" }, autor, "publicada"), false);
  assert.equal(podeRepublicar({ status: "oculta" }, admin, "publicada"), true);
  assert.equal(podeRepublicar({ status: "oculta" }, autor, "rascunho"), true);
  assert.equal(podeRepublicar({ status: "rascunho", oculta_admin: true }, autor, "publicada"), false);
  assert.equal(podeRepublicar({ status: "publicada" }, autor, "publicada"), true);
  assert.equal(podeRepublicar(null, autor, "publicada"), true);
  assert.equal(podeDenunciar({ status: "publicada", publicada: true }), true);
  assert.equal(podeDenunciar({ status: "oculta", publicada: false }), false);
  assert.equal(podeDenunciar({ status: "rascunho", publicada: false }), false);
  assert.equal(podeDenunciar({ status: "publicada", publicada: true, excluida: true }), false);
});
