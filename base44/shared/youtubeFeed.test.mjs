import assert from "node:assert/strict";
import test from "node:test";
import { canalDoHtml, lerCanal, lerFeed } from "./youtubeFeed.js";

const CANAL = "UCabcdefghijklmnopqrstuv";

test("lerCanal entende handle, link e id", () => {
  assert.deepEqual(lerCanal("@meucanal"), { handle: "meucanal" });
  assert.deepEqual(lerCanal("meucanal"), { handle: "meucanal" });
  assert.deepEqual(lerCanal("https://www.youtube.com/@meucanal/videos"), { handle: "meucanal" });
  assert.deepEqual(lerCanal(`youtube.com/channel/${CANAL}`), { channelId: CANAL });
  assert.deepEqual(lerCanal(CANAL), { channelId: CANAL });
  assert.equal(lerCanal("https://example.com/@x"), null);
  assert.equal(lerCanal(""), null);
});

test("canalDoHtml acha o id do canal", () => {
  assert.equal(canalDoHtml(`<link rel="canonical" href="https://www.youtube.com/channel/${CANAL}">`), CANAL);
  assert.equal(canalDoHtml(`x"channelId":"${CANAL}"y`), CANAL);
  assert.equal(canalDoHtml("<html></html>"), null);
});

test("lerFeed devolve do mais recente para o mais antigo e reconhece shorts", () => {
  const entry = (id, titulo, data, link) => `<entry><yt:videoId>${id}</yt:videoId><title>${titulo}</title>
    <link rel="alternate" href="${link}"/><published>${data}</published>
    <media:group><media:thumbnail url="https://i.ytimg.com/vi/${id}/hqdefault.jpg" width="480" height="360"/></media:group></entry>`;
  const xml = `<feed>
    ${entry("aaaaaaaaaaa", "Antigo &amp; bom", "2026-01-01T10:00:00+00:00", "https://www.youtube.com/watch?v=aaaaaaaaaaa")}
    ${entry("bbbbbbbbbbb", "Novo", "2026-03-01T10:00:00+00:00", "https://www.youtube.com/shorts/bbbbbbbbbbb")}
  </feed>`;
  const v = lerFeed(xml);
  assert.deepEqual(v.map((x) => x.video_id), ["bbbbbbbbbbb", "aaaaaaaaaaa"]);
  assert.equal(v[0].vertical, true);
  assert.equal(v[0].url, "https://www.youtube.com/shorts/bbbbbbbbbbb");
  assert.equal(v[1].title, "Antigo & bom");
  assert.equal(v[1].publicado_em, "2026-01-01T10:00:00.000Z");
  assert.deepEqual(lerFeed(""), []);
});
