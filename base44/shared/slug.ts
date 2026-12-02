// Mesma regra do src/lib/slug.js: "Noite de Jogos" vira "noite-de-jogos".
export function slugify(texto: string): string {
  return (texto || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

// Gera um slug livre na entidade: "nome", "nome-2", "nome-3"…
export async function gerarSlugUnico(entidade, nome: string, padrao = "item"): Promise<string> {
  const base = slugify(nome) || padrao;
  let slug = base;
  for (let i = 2; ; i++) {
    const r = await entidade.filter({ slug }, { limit: 1 });
    if ((r.items || []).length === 0) return slug;
    slug = `${base}-${i}`;
  }
}
