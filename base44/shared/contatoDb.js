import { contatoVisivel } from "./contatoMonitor.js";
import { manterMaisAntiga } from "./monitores.js";
import { listarTudo } from "./paginar.js";

export async function gravarContato(db, monitor, contato) {
  if (!monitor?.id) return null;
  const dados = {
    monitor_id: monitor.id,
    owner_id: monitor.owner_id || "",
    ...contatoVisivel(contato),
  };
  const existentes = await listarTudo(db.ContatoMonitor, { monitor_id: monitor.id }, { limit: 20 });
  const escolha = manterMaisAntiga(existentes);
  const salvo = escolha.manter
    ? await db.ContatoMonitor.update(escolha.manter.id, dados)
    : await db.ContatoMonitor.create(dados);
  for (const extra of escolha.duplicatas) {
    await db.ContatoMonitor.delete(extra.id).catch(() => null);
  }
  const doDono = monitor.owner_id
    ? await listarTudo(db.ContatoMonitor, { owner_id: monitor.owner_id }, { limit: 20 })
    : [];
  for (const item of doDono) {
    if (item.monitor_id !== monitor.id) await db.ContatoMonitor.delete(item.id).catch(() => null);
  }
  return salvo;
}

export async function apagarContatosDoMonitor(db, monitorId) {
  const lista = await listarTudo(db.ContatoMonitor, { monitor_id: monitorId }, { limit: 20 });
  for (const item of lista) await db.ContatoMonitor.delete(item.id).catch(() => null);
}

export async function limparContatoNoPerfil(db, monitorId) {
  await db.Monitor.update(monitorId, { whatsapp: "", instagram: "", email: "" }).catch(() => null);
}
