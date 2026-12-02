export async function listarTudo(entity, query, options = {}) {
  const limit = options.limit || 100;
  const maxPaginas = options.maxPaginas || 100;
  const itens = [];
  let cursor;
  for (let i = 0; i < maxPaginas; i++) {
    const page = await entity.filter(query, {
      sort: options.sort,
      limit,
      fields: options.fields,
      cursor,
    });
    if (Array.isArray(page)) {
      itens.push(...page);
      break;
    }
    itens.push(...(page?.items || []));
    if (!page?.has_more || !page?.next_cursor) break;
    cursor = page.next_cursor;
  }
  return itens;
}

export async function listarPorIds(entity, campo, ids, options = {}) {
  const unicos = [...new Set((ids || []).filter(Boolean))];
  const itens = [];
  const tamanho = options.tamanho || 40;
  for (let i = 0; i < unicos.length; i += tamanho) {
    const lote = unicos.slice(i, i + tamanho);
    const pagina = await listarTudo(entity, { [campo]: { $in: lote } }, options);
    itens.push(...pagina);
  }
  return itens;
}
