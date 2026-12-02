import assert from "node:assert/strict";
import test from "node:test";
import { conviteDisponivel, exigeConvite, listarCodigos, normalizarCodigo } from "./convites.js";

test("normaliza espaços e caixa", () => {
  assert.equal(normalizarCodigo(" ab c-12 "), "ABC-12");
  assert.equal(normalizarCodigo(null), "");
});

test("lista códigos de texto livre sem repetir", () => {
  assert.deepEqual(listarCodigos("abc1\nABC1, xyz2;  q\n\nlongo-3"), ["ABC1", "XYZ2", "LONGO-3"]);
  assert.deepEqual(listarCodigos(""), []);
});

test("só exige convite em inscrição pelo site", () => {
  assert.equal(exigeConvite({ convite_obrigatorio: true }), true);
  assert.equal(exigeConvite({ convite_obrigatorio: true, tem_inscricao: false }), false);
  assert.equal(exigeConvite({ convite_obrigatorio: true, inscricao_tipo: "link" }), false);
  assert.equal(exigeConvite({}), false);
});

test("código usado ou de outro evento não vale", () => {
  assert.equal(conviteDisponivel({ evento_id: "e1", usado: false }, "e1"), true);
  assert.equal(conviteDisponivel({ evento_id: "e1", usado: true }, "e1"), false);
  assert.equal(conviteDisponivel({ evento_id: "e2", usado: false }, "e1"), false);
  assert.equal(conviteDisponivel(null, "e1"), false);
});
