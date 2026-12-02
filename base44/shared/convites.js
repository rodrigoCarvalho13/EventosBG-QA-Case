// Convite pago: o dono do evento cadastra códigos; cada código vale uma única inscrição.

export const MAX_CODIGOS_POR_ENVIO = 500;

export function normalizarCodigo(valor) {
  return String(valor ?? "").replace(/\s+/g, "").toUpperCase();
}

// Aceita texto livre (uma linha, vírgula ou ponto e vírgula por código) e devolve códigos únicos.
export function listarCodigos(texto) {
  const vistos = new Set();
  const codigos = [];
  for (const parte of String(texto ?? "").split(/[\n\r,;]+/)) {
    const codigo = normalizarCodigo(parte);
    if (codigo.length < 3 || codigo.length > 64 || vistos.has(codigo)) continue;
    vistos.add(codigo);
    codigos.push(codigo);
  }
  return codigos;
}

export function exigeConvite(evento) {
  return !!evento?.convite_obrigatorio && evento?.tem_inscricao !== false && evento?.inscricao_tipo !== "link";
}

export function conviteDisponivel(registro, eventoId) {
  return !!registro && !registro.usado && registro.evento_id === eventoId;
}
