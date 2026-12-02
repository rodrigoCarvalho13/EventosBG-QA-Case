import { validarContato } from "./contatoMonitor.js";

export {
  CAMPOS_CONTATO,
  TEXTO_CONTATO_APOS_CONFIRMACAO,
  contatoVisivel,
  dadosPessoaisVisiveis,
  linkInstagram,
  linkWhatsapp,
  podeVerContato,
  reservaLiberaContato,
} from "./contatoMonitor.js";

export const UFS = ["AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG", "PA", "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO"];

export const DIAS = [
  { id: "domingo", label: "Domingo", curto: "Dom" },
  { id: "segunda", label: "Segunda", curto: "Seg" },
  { id: "terca", label: "Terça", curto: "Ter" },
  { id: "quarta", label: "Quarta", curto: "Qua" },
  { id: "quinta", label: "Quinta", curto: "Qui" },
  { id: "sexta", label: "Sexta", curto: "Sex" },
  { id: "sabado", label: "Sábado", curto: "Sáb" },
];

export const PASSO_MIN = 30;
export const SEMANAS_AGENDA = 4;
export const MESES_AGENDA = 4;

export const NOMES_MES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

export const ROTULO_DIA = {
  passado: "Passado",
  disponivel: "Disponível",
  parcial: "Disponível, com horário reservado",
  bloqueado: "Bloqueado",
  reservado: "Reservado",
  fechado: "Indisponível",
};
export const DURACOES = [1, 2, 3, 4];

// Durações que o cliente pode pedir: de 1h até o maior bloco que o monitor abriu
// (ex.: sábado das 08:00 às 20:00 = 12h libera 1h…12h). Sem agenda, cai no padrão.
export function duracoesDisponiveis(monitor) {
  const blocos = [...(monitor?.disponibilidade || []), ...(monitor?.dias_extras || [])];
  const maior = blocos.reduce((m, b) => Math.max(m, normalizarDuracao(b?.horas) || 0), 0);
  if (!maior) return DURACOES;
  if (maior < 1) return [maior];
  return Array.from({ length: Math.floor(maior) }, (_, i) => i + 1);
}

export const CRITERIOS_AVALIACAO = [
  { id: "didatica", label: "Didática", dica: "Explicou as regras de forma clara" },
  { id: "conhecimento", label: "Conhecimento dos jogos", dica: "Dominava o jogo e tirou as dúvidas" },
  { id: "simpatia", label: "Simpatia e atendimento", dica: "Foi receptivo e paciente com o grupo" },
  { id: "pontualidade", label: "Pontualidade", dica: "Chegou e começou no horário combinado" },
  { id: "organizacao", label: "Organização da mesa", dica: "Mesa pronta e partida bem conduzida" },
];

export const GENEROS = [
  { id: "mulher", label: "Mulher" },
  { id: "homem", label: "Homem" },
  { id: "nao_binario", label: "Não binário" },
  { id: "outro", label: "Outro" },
  { id: "nao_informar", label: "Prefiro não informar" },
];

export const ESTILOS_SUGERIDOS = [
  "Estratégia", "Party games", "Cooperativos", "Família", "Cartas", "RPG",
  "Euro", "Ameritrash", "Dedução", "Jogos leves", "Jogos pesados", "Deckbuilding",
  "Worker placement", "Área de controle", "Legacy", "Solo", "Infantil", "Abstratos",
  "Wargame", "Narrativos",
];

export const SERVICOS_SUGERIDOS = [
  "Monitor", "Consultor", "Professor", "Mestre de RPG", "Animador de eventos",
  "Árbitro", "Demonstrador", "Organizador de mesas", "Facilitador",
];

export const TIPOS_EVENTO_SUGERIDOS = [
  "Particular / festa", "Feira", "Demonstração de jogo", "Evento corporativo", "Loja / luderia",
  "Aniversário", "Escola", "Convenção", "Campeonato", "Meetup",
];

export const JOGOS_SUGERIDOS = [
  "Catan", "Azul", "Wingspan", "Ticket to Ride", "Carcassonne", "Codenames", "Dixit",
  "7 Wonders", "Pandemic", "Splendor", "Cascadia", "Heat", "The Crew", "Hanabi",
  "Just One", "Ark Nova", "Terraforming Mars", "Everdell", "Scythe", "Root",
  "Spirit Island", "Brass", "Dune: Imperium", "Clank!", "Concordia", "Great Western Trail",
  "Agricola", "Puerto Rico", "Power Grid", "Unmatched", "Mysterium", "Decrypto",
  "Skull", "The Mind", "Dobble", "Kingdomino", "Sushi Go", "Love Letter", "Coup",
  "Exploding Kittens", "Zombicide", "Marvel Champions", "Magic: The Gathering", "Pokémon",
];

export const DIAS_EXPIRACAO = 7;
export const LIMITE_PENDENTES = 5;

export const STATUS_RESERVA = {
  solicitada: { label: "Solicitada", descricao: "Aguardando o monitor confirmar" },
  confirmada: { label: "Confirmada", descricao: "Falta os dois confirmarem o pagamento" },
  paga: { label: "Paga e agendada", descricao: "Pagamento confirmado pelos dois lados" },
  finalizada: { label: "Finalizada", descricao: "Atendimento concluído" },
  cancelada: { label: "Cancelada", descricao: "Reserva cancelada" },
  expirada: { label: "Expirada", descricao: "O prazo passou sem confirmação ou sem os dois pagamentos" },
};

const DIA_POR_INDICE = DIAS.map((d) => d.id);

export function semAcento(texto) {
  return String(texto || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export function dataHoraBrasilia(agora) {
  if (agora && typeof agora === "object" && !(agora instanceof Date) && typeof agora.data === "string" && Number.isFinite(agora.minutos)) {
    return { data: String(agora.data), minutos: agora.minutos };
  }
  const instante = agora instanceof Date ? agora : new Date();
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const parts = Object.fromEntries(fmt.formatToParts(instante).map((p) => [p.type, p.value]));
  let hour = Number(parts.hour);
  if (hour === 24) hour = 0;
  return {
    data: `${parts.year}-${parts.month}-${parts.day}`,
    minutos: hour * 60 + Number(parts.minute),
  };
}

export function diaDaSemana(dataIso) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dataIso || "")) return null;
  const [y, m, d] = dataIso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 15, 0, 0));
  if (Number.isNaN(dt.getTime())) return null;
  return DIA_POR_INDICE[dt.getUTCDay()];
}

export function fimDoHorizonte(agora) {
  const ref = dataHoraBrasilia(agora);
  const [y, m] = ref.data.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + MESES_AGENDA, 0, 15)).toISOString().slice(0, 10);
}

export function dataNoHorizonte(data, agora) {
  const ref = dataHoraBrasilia(agora);
  return /^\d{4}-\d{2}-\d{2}$/.test(data || "") && data >= ref.data && data <= fimDoHorizonte(ref);
}

export function datasNoHorizonte(agora) {
  const ref = dataHoraBrasilia(agora);
  const fim = fimDoHorizonte(ref);
  const [y, m, d] = ref.data.split("-").map(Number);
  const lista = [];
  let cursor = Date.UTC(y, m - 1, d, 15);
  for (let i = 0; i < 200; i++) {
    const iso = new Date(cursor).toISOString().slice(0, 10);
    if (iso > fim) break;
    lista.push(iso);
    cursor += 86400000;
  }
  return lista;
}

export function mesesDoHorizonte(agora) {
  const ref = dataHoraBrasilia(agora);
  const [y, m] = ref.data.split("-").map(Number);
  const lista = [];
  for (let i = 0; i < MESES_AGENDA; i++) {
    const dt = new Date(Date.UTC(y, m - 1 + i, 1, 15));
    lista.push({ ano: dt.getUTCFullYear(), mes: dt.getUTCMonth() });
  }
  return lista;
}

export function gradeDoMes(ano, mes) {
  const primeiro = new Date(Date.UTC(ano, mes, 1, 15));
  const inicio = primeiro.getUTCDay();
  const total = new Date(Date.UTC(ano, mes + 1, 0, 15)).getUTCDate();
  const celulas = [];
  for (let i = 0; i < inicio; i++) celulas.push(null);
  for (let dia = 1; dia <= total; dia++) {
    celulas.push(`${ano}-${String(mes + 1).padStart(2, "0")}-${String(dia).padStart(2, "0")}`);
  }
  while (celulas.length % 7 !== 0) celulas.push(null);
  return celulas;
}

export function datasEntre(a, b) {
  if (!diaDaSemana(a) || !diaDaSemana(b)) return [];
  const ini = a < b ? a : b;
  const fim = a < b ? b : a;
  const lista = [];
  let cursor = Date.parse(`${ini}T15:00:00Z`);
  const limite = Date.parse(`${fim}T15:00:00Z`);
  for (let i = 0; i < 62 && cursor <= limite; i++) {
    lista.push(new Date(cursor).toISOString().slice(0, 10));
    cursor += 86400000;
  }
  return lista;
}

export function datasAgenda(semanas = SEMANAS_AGENDA, agora) {
  const ref = dataHoraBrasilia(agora);
  const [y, m, d] = ref.data.split("-").map(Number);
  const inicio = Date.UTC(y, m - 1, d, 15, 0, 0);
  const lista = [];
  for (let i = 0; i < semanas * 7; i++) {
    lista.push(new Date(inicio + i * 86400000).toISOString().slice(0, 10));
  }
  return lista;
}

export function minutosDoHorario(hhmm) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm || "").trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return null;
  return h * 60 + min;
}

export function horarioDeMinutos(total) {
  const h = Math.floor(total / 60);
  const min = total % 60;
  return `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
}

export function normalizarHorario(valor) {
  const min = minutosDoHorario(valor);
  if (min == null) return null;
  return horarioDeMinutos(min);
}

export function normalizarDuracao(valor) {
  const n = Number(valor);
  if (!Number.isFinite(n)) return null;
  const meio = Math.round(n * 2) / 2;
  if (Math.abs(meio - n) > 0.001) return null;
  if (meio < 0.5 || meio > 12) return null;
  return meio;
}

export function fimDoHorario(inicio, duracaoHoras) {
  const ini = minutosDoHorario(inicio);
  const dur = normalizarDuracao(duracaoHoras);
  if (ini == null || dur == null) return "";
  return horarioDeMinutos(ini + Math.round(dur * 60));
}

export function formatarData(iso) {
  const p = String(iso || "").split("-");
  return p.length === 3 ? `${p[2]}/${p[1]}/${p[0]}` : "";
}

export function formatarDataLonga(iso) {
  if (!diaDaSemana(iso)) return "";
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 15, 0, 0));
  const texto = new Intl.DateTimeFormat("pt-BR", {
    timeZone: "UTC",
    weekday: "short",
    day: "2-digit",
    month: "short",
  }).format(dt);
  return texto.replace(".", "");
}

export function formatarPreco(valor) {
  const n = Number(valor);
  if (!Number.isFinite(n) || n <= 0) return null;
  return n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function textoPreco(monitor) {
  const partes = [];
  const hora = formatarPreco(monitor?.preco_hora);
  if (hora) partes.push(`a partir de ${hora}/hora`);
  return partes.join(" · ");
}

export function precoReferencia(monitor) {
  const vals = [monitor?.preco_hora].map(Number).filter((n) => Number.isFinite(n) && n > 0);
  return vals.length ? Math.min(...vals) : null;
}

export function idadeVisivel(idade) {
  const n = Number(idade);
  if (!Number.isInteger(n) || n < 1) return "";
  return `${n} anos`;
}

export function generoVisivel(genero) {
  if (!genero || genero === "nao_informar") return "";
  return GENEROS.find((g) => g.id === genero)?.label || "";
}

export function parsePreco(valor) {
  if (valor == null) return null;
  let s = String(valor).trim().replace(/\s/g, "").replace(/^R\$/i, "");
  if (!s) return null;
  if (s.includes(",") && s.includes(".")) s = s.replace(/\./g, "").replace(",", ".");
  else s = s.replace(",", ".");
  const n = Number(s);
  if (!Number.isFinite(n)) return null;
  return Math.round(n * 100) / 100;
}

export const monitorPath = (m) => `/monitores/${m?.slug || m?.id || ""}`;

export function resumoLocais(monitor, limite = 2) {
  const rotulos = (monitor?.locais || [])
    .map((l) => {
      const cidade = l?.cidade ? `${l.cidade}${l.estado ? ` · ${l.estado}` : ""}` : (l?.estado || "");
      if (l?.bairro && cidade) return `${l.bairro}, ${cidade}`;
      return l?.bairro || cidade;
    })
    .filter(Boolean);
  const unicos = [...new Set(rotulos)];
  if (!unicos.length) return (monitor?.cidades || []).filter(Boolean).join(", ");
  if (unicos.length <= limite) return unicos.join(", ");
  return `${unicos.slice(0, limite).join(", ")} +${unicos.length - limite}`;
}

export function rotuloLocal(local) {
  if (!local) return "";
  const lugar = [local.local, local.bairro, local.cidade].filter(Boolean).join(" · ");
  return local.estado ? `${lugar} (${local.estado})` : lugar;
}

function blocosDoDia(disponibilidade, dia) {
  return (disponibilidade || []).filter((b) => b?.dia === dia);
}

export function horariosLivres({ disponibilidade, data, duracaoHoras, ocupados, agora, dias_bloqueados, dias_extras }) {
  const dia = diaDaSemana(data);
  const dur = normalizarDuracao(duracaoHoras);
  if (!dia || dur == null) return [];
  if ((dias_bloqueados || []).includes(data)) return [];
  const extra = (dias_extras || []).find((item) => item?.data === data);
  const blocos = extra ? [extra] : blocosDoDia(disponibilidade, dia);
  const durMin = Math.round(dur * 60);
  const ref = agora === null ? null : dataHoraBrasilia(agora);
  const hoje = !!ref && ref.data === data;
  const livres = [];
  for (const bloco of blocos) {
    const ini = minutosDoHorario(bloco.inicio);
    const horas = Number(bloco.horas);
    if (ini == null || !(horas > 0)) continue;
    const fim = ini + Math.round(horas * 60);
    for (let t = ini; t + durMin <= fim; t += PASSO_MIN) {
      if (hoje && ref && t <= ref.minutos) continue;
      const bate = (ocupados || []).some((o) => {
        if (o?.data !== data || !statusOcupaHorario(o?.status)) return false;
        const oIni = minutosDoHorario(o.inicio);
        const oDur = normalizarDuracao(o.duracao_horas);
        if (oIni == null || oDur == null) return false;
        return t < oIni + Math.round(oDur * 60) && oIni < t + durMin;
      });
      if (!bate) livres.push(horarioDeMinutos(t));
    }
  }
  return [...new Set(livres)];
}

export function temConflito(reservas, pedido) {
  const ini = minutosDoHorario(pedido?.inicio);
  const dur = normalizarDuracao(pedido?.duracao_horas);
  if (ini == null || dur == null || !pedido?.data) return true;
  const fim = ini + Math.round(dur * 60);
  return (reservas || []).some((r) => {
    if (!r || !statusOcupaHorario(r.status)) return false;
    if (pedido.ignorarId && r.id === pedido.ignorarId) return false;
    if (r.data !== pedido.data) return false;
    const oIni = minutosDoHorario(r.inicio);
    const oDur = normalizarDuracao(r.duracao_horas);
    if (oIni == null || oDur == null) return false;
    return ini < oIni + Math.round(oDur * 60) && oIni < fim;
  });
}

export function horarioDisponivel(monitor, ocupados, pedido, agora) {
  const ref = dataHoraBrasilia(agora);
  if (!dataNoHorizonte(pedido?.data, ref)) return false;
  const inicio = normalizarHorario(pedido?.inicio);
  if (!inicio) return false;
  const livres = horariosLivres({
    disponibilidade: monitor?.disponibilidade,
    data: pedido.data,
    duracaoHoras: pedido.duracao_horas,
    ocupados,
    agora: ref,
    dias_bloqueados: monitor?.dias_bloqueados,
    dias_extras: monitor?.dias_extras,
  });
  return livres.includes(inicio);
}

export function horasModelo(disponibilidade) {
  const primeiro = (disponibilidade || []).find((b) => normalizarHorario(b?.inicio) && normalizarDuracao(b?.horas));
  if (!primeiro) return { inicio: "14:00", horas: 4 };
  return { inicio: normalizarHorario(primeiro.inicio), horas: normalizarDuracao(primeiro.horas) };
}

export function aplicarFaixaDias(atual, datas, acao) {
  const bloqueados = new Set(atual?.dias_bloqueados || []);
  const extras = new Map((atual?.dias_extras || []).map((d) => [d.data, { data: d.data, inicio: d.inicio, horas: d.horas }]));
  const modelo = horasModelo(atual?.disponibilidade);
  for (const data of datas || []) {
    if (!diaDaSemana(data)) continue;
    const semanal = (atual?.disponibilidade || []).some((b) => b.dia === diaDaSemana(data));
    if (acao === "bloqueado") {
      bloqueados.add(data);
      extras.delete(data);
    } else {
      bloqueados.delete(data);
      if (semanal) extras.delete(data);
      else if (!extras.has(data)) extras.set(data, { data, inicio: modelo.inicio, horas: modelo.horas });
    }
  }
  return {
    dias_bloqueados: [...bloqueados].sort(),
    dias_extras: [...extras.values()].sort((a, b) => a.data.localeCompare(b.data)),
  };
}

export function estadoDiaCalendario(monitor, data, opcoes = {}) {
  const ref = dataHoraBrasilia(opcoes.agora);
  if (!diaDaSemana(data) || data < ref.data) return "passado";
  if (!dataNoHorizonte(data, ref)) return "fechado";
  const ocupados = opcoes.ocupados;
  const livres = horariosLivres({
    disponibilidade: monitor?.disponibilidade,
    data,
    duracaoHoras: opcoes.duracaoHoras || 1,
    ocupados,
    agora: ref,
    dias_bloqueados: monitor?.dias_bloqueados,
    dias_extras: monitor?.dias_extras,
  });
  const reservado = (ocupados || []).some((o) => o?.data === data && statusOcupaHorario(o?.status));
  if (livres.length) return reservado ? "parcial" : "disponivel";
  if (reservado) return "reservado";
  if ((monitor?.dias_bloqueados || []).includes(data)) return "bloqueado";
  return "fechado";
}

export const MAX_JOGOS_PERFIL = 1000;

export function dividirLista(lista) {
  return (Array.isArray(lista) ? lista : [lista]).flatMap((item) => String(item ?? "").split(/[\n\r;,]+/));
}

function dedupeTexto(lista, max) {
  const vistos = new Set();
  const saida = [];
  for (const item of lista || []) {
    const limpo = String(item || "").trim().replace(/\s+/g, " ");
    if (!limpo) continue;
    const chave = semAcento(limpo);
    if (vistos.has(chave)) continue;
    vistos.add(chave);
    saida.push(limpo.slice(0, max));
  }
  return saida;
}

export function validarPerfil(body) {
  const erros = [];
  const name = String(body?.name || "").trim().replace(/\s+/g, " ");
  if (name.length < 2) erros.push("Informe seu nome (pelo menos 2 letras).");
  if (name.length > 80) erros.push("O nome pode ter no máximo 80 caracteres.");

  const bio = String(body?.bio || "").trim();
  if (bio.length < 20) erros.push("Conte um pouco sobre você na bio (pelo menos 20 caracteres).");
  if (bio.length > 2000) erros.push("A bio pode ter no máximo 2000 caracteres.");

  const photo = String(body?.photo_url || "").trim();
  if (photo && !/^https?:\/\//i.test(photo)) erros.push("A foto precisa ser um endereço válido.");

  let idade = 0;
  const idadeTexto = body?.idade == null ? "" : String(body.idade).trim();
  if (idadeTexto && idadeTexto !== "0") {
    if (!/^\d{1,3}$/.test(idadeTexto)) {
      erros.push("A idade, se informada, precisa ser um número inteiro.");
    } else {
      const n = Number(idadeTexto);
      if (n < 14 || n > 120) erros.push("A idade, se informada, precisa ficar entre 14 e 120.");
      else idade = n;
    }
  }

  const generoBruto = String(body?.genero || "").trim();
  let genero = "";
  if (generoBruto) {
    if (!GENEROS.some((g) => g.id === generoBruto)) erros.push("Escolha uma opção de gênero da lista.");
    else genero = generoBruto;
  }

  // Lista colada de uma vez (uma linha por jogo, ou separada por vírgula/;) vira um jogo por item.
  const jogos = dedupeTexto(dividirLista(body?.jogos), 80);
  if (!jogos.length) erros.push("Inclua pelo menos um jogo que você ensina.");
  if (jogos.length > MAX_JOGOS_PERFIL) erros.push(`Liste no máximo ${MAX_JOGOS_PERFIL} jogos.`);

  let acervoQtd = 0;
  const acervoTexto = body?.acervo_qtd == null ? "" : String(body.acervo_qtd).trim();
  if (acervoTexto && acervoTexto !== "0") {
    if (!/^\d{1,5}$/.test(acervoTexto)) erros.push("A quantidade de jogos precisa ser um número inteiro.");
    else acervoQtd = Number(acervoTexto);
  }
  const jogosObs = String(body?.jogos_obs || "").trim().slice(0, 600);

  const estilos = dedupeTexto(body?.estilos, 40);
  if (!estilos.length) erros.push("Inclua pelo menos um estilo de jogo que você conhece.");
  if (estilos.length > 20) erros.push("Liste no máximo 20 estilos.");

  const servicos = dedupeTexto(body?.servicos, 40);
  if (!servicos.length) erros.push("Inclua pelo menos um tipo de serviço.");
  if (servicos.length > 12) erros.push("Liste no máximo 12 tipos de serviço.");

  const tiposEvento = dedupeTexto(body?.tipos_evento, 40);
  if (!tiposEvento.length) erros.push("Inclua pelo menos um tipo de evento que você atende.");
  if (tiposEvento.length > 12) erros.push("Liste no máximo 12 tipos de evento.");

  const precoHora = parsePreco(body?.preco_hora);
  if (body?.preco_hora !== "" && body?.preco_hora != null && String(body.preco_hora).trim() !== "" && precoHora == null) {
    erros.push("O valor mínimo por hora não é um número válido.");
  }
  if (precoHora != null && precoHora <= 0) {
    erros.push("O valor por hora precisa ser maior que zero.");
  }
  if (precoHora != null && precoHora > 100000) {
    erros.push("O valor informado é alto demais.");
  }
  if (!(precoHora > 0)) {
    erros.push("Informe o valor mínimo por hora.");
  }

  const locaisBrutos = Array.isArray(body?.locais) ? body.locais : [];
  const locais = [];
  const locaisVistos = new Set();
  for (const item of locaisBrutos) {
    const estado = String(item?.estado || "").trim().toUpperCase();
    const cidade = String(item?.cidade || "").trim().replace(/\s+/g, " ");
    const bairro = String(item?.bairro || "").trim().replace(/\s+/g, " ");
    const local = String(item?.local || "").trim().replace(/\s+/g, " ").slice(0, 120);
    if (!estado && !cidade && !bairro && !local) continue;
    if (!UFS.includes(estado)) {
      erros.push("Escolha o estado de cada local que você atende.");
      continue;
    }
    if (cidade.length < 2) {
      erros.push("Informe a cidade de cada local que você atende.");
      continue;
    }
    if (bairro.length < 2) {
      erros.push("Informe o bairro de cada local que você atende.");
      continue;
    }
    const chave = `${estado}|${semAcento(cidade)}|${semAcento(bairro)}|${semAcento(local)}`;
    if (locaisVistos.has(chave)) continue;
    locaisVistos.add(chave);
    locais.push({ estado, cidade: cidade.slice(0, 80), bairro: bairro.slice(0, 80), local });
  }
  if (!locais.length) erros.push("Inclua pelo menos um bairro e uma cidade que você atende.");
  if (locais.length > 20) erros.push("Liste no máximo 20 locais.");

  const contato = validarContato(body);
  erros.push(...contato.erros);

  const disponibilidade = [];
  const porDia = new Map();
  for (const bloco of Array.isArray(body?.disponibilidade) ? body.disponibilidade : []) {
    const dia = String(bloco?.dia || "");
    if (!DIAS.some((d) => d.id === dia)) {
      erros.push("Escolha um dia da semana válido na disponibilidade.");
      continue;
    }
    const inicio = normalizarHorario(bloco?.inicio);
    const horas = normalizarDuracao(bloco?.horas);
    if (!inicio) {
      erros.push(`Informe o horário de início ${DIAS.find((d) => d.id === dia)?.label?.toLowerCase() || "do dia"}.`);
      continue;
    }
    if (horas == null) {
      erros.push("Informe por quantas horas você atende em cada dia (de 30 minutos a 12 horas).");
      continue;
    }
    const ini = minutosDoHorario(inicio);
    if (ini + Math.round(horas * 60) > 24 * 60) {
      erros.push("Cada horário precisa terminar no mesmo dia.");
      continue;
    }
    const faixa = { dia, inicio, horas, ini, fim: ini + Math.round(horas * 60) };
    const lista = porDia.get(dia) || [];
    if (lista.some((o) => faixa.ini < o.fim && o.ini < faixa.fim)) {
      erros.push("Há horários sobrepostos no mesmo dia. Ajuste a disponibilidade.");
    }
    lista.push(faixa);
    porDia.set(dia, lista);
    disponibilidade.push({ dia, inicio, horas });
  }
  if (!disponibilidade.length) erros.push("Marque pelo menos um dia e horário em que você pode atender.");
  if (disponibilidade.length > 21) erros.push("A disponibilidade tem horários demais.");

  const diasBloqueados = [];
  const bloqueadosVistos = new Set();
  for (const item of Array.isArray(body?.dias_bloqueados) ? body.dias_bloqueados : []) {
    const data = String(item || "");
    if (!diaDaSemana(data)) {
      erros.push("Há uma data bloqueada inválida.");
      continue;
    }
    if (bloqueadosVistos.has(data)) continue;
    bloqueadosVistos.add(data);
    diasBloqueados.push(data);
  }
  if (diasBloqueados.length > 400) erros.push("Há dias bloqueados demais.");

  const diasExtras = [];
  const extrasVistos = new Set();
  for (const item of Array.isArray(body?.dias_extras) ? body.dias_extras : []) {
    const data = String(item?.data || "");
    if (!diaDaSemana(data)) {
      erros.push("Há uma data avulsa inválida.");
      continue;
    }
    if (bloqueadosVistos.has(data) || extrasVistos.has(data)) continue;
    if (disponibilidade.some((b) => b.dia === diaDaSemana(data))) continue;
    const inicio = normalizarHorario(item?.inicio);
    const horas = normalizarDuracao(item?.horas);
    if (!inicio || horas == null) {
      erros.push("Informe o horário dos dias abertos fora da semana.");
      continue;
    }
    const ini = minutosDoHorario(inicio);
    if (ini + Math.round(horas * 60) > 24 * 60) {
      erros.push("O horário de um dia avulso precisa terminar no mesmo dia.");
      continue;
    }
    extrasVistos.add(data);
    diasExtras.push({ data, inicio, horas });
  }
  if (diasExtras.length > 180) erros.push("Há dias avulsos demais.");
  diasBloqueados.sort();
  diasExtras.sort((a, b) => a.data.localeCompare(b.data));

  const estados = [...new Set(locais.map((l) => l.estado))];
  const cidades = [...new Set(locais.map((l) => l.cidade))];
  const bairros = [...new Set(locais.map((l) => l.bairro))];

  return {
    ok: erros.length === 0,
    erros: [...new Set(erros)],
    contato: contato.contato,
    perfil: {
      name,
      idade,
      genero,
      bio,
      photo_url: photo,
      jogos,
      acervo_qtd: acervoQtd,
      jogos_obs: jogosObs,
      estilos,
      servicos,
      tipos_evento: tiposEvento,
      preco_hora: precoHora > 0 ? precoHora : 0,
      // O valor por diária deixou de existir; zerar aqui limpa dados antigos no próximo salvamento.
      preco_diaria: 0,
      transporte_incluso: false,
      alimentacao_inclusa: false,
      locais,
      estados,
      cidades,
      bairros,
      disponibilidade,
      dias_bloqueados: diasBloqueados,
      dias_extras: diasExtras,
      publicado: body?.publicado === false ? false : true,
    },
  };
}

export const MAX_JOGOS_EVENTO = 300;

// Aceita array ou texto colado (um jogo por linha, ou separados por vírgula/;), sem repetir.
export function listaJogosEvento(valor) {
  const itens = Array.isArray(valor) ? valor : String(valor || "").split(/[\n;,]+/);
  const vistos = new Set();
  const saida = [];
  for (const item of itens) {
    const nome = String(item || "").trim().replace(/^[-•*\d.)\s]+(?=\S)/, "").replace(/\s+/g, " ").slice(0, 80);
    const chave = semAcento(nome);
    if (nome.length < 2 || vistos.has(chave)) continue;
    vistos.add(chave);
    saida.push(nome);
  }
  return saida;
}

export function validarPedidoReserva(monitor, ocupados, body, agora = new Date()) {
  const erros = [];
  if (!monitor || monitor.publicado === false) erros.push("Este monitor não está disponível para reserva.");
  const jogosEvento = listaJogosEvento(body?.jogos_evento);
  if (!jogosEvento.length) erros.push("Informe os jogos que vão estar no evento, para o monitor se preparar.");
  if (jogosEvento.length > MAX_JOGOS_EVENTO) erros.push(`Liste no máximo ${MAX_JOGOS_EVENTO} jogos do evento.`);
  // Jogo que o cliente mais quer aprender (opcional); sem ele, o resumo vem da lista do evento.
  const jogoLista = (monitor?.jogos || []).find((j) => semAcento(j) === semAcento(body?.jogo));
  const jogo = jogoLista || (jogosEvento.length > 1 ? `${jogosEvento[0]} e mais ${jogosEvento.length - 1}` : jogosEvento[0] || "");
  const duracao = normalizarDuracao(body?.duracao_horas);
  if (duracao == null) erros.push("Escolha uma duração válida.");
  const inicio = normalizarHorario(body?.inicio);
  if (!inicio) erros.push("Escolha um horário.");
  const data = String(body?.data || "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) erros.push("Escolha uma data.");
  const local = (monitor?.locais || []).find((l) =>
    l.estado === String(body?.local_estado || "").toUpperCase()
    && semAcento(l.cidade) === semAcento(body?.local_cidade)
    && semAcento(l.bairro || "") === semAcento(body?.local_bairro || "")
    && semAcento(l.local || "") === semAcento(body?.local_nome || "")
  );
  if (monitor && !local) erros.push("Escolha um local que o monitor atende.");
  const observacao = String(body?.observacao || "").trim().slice(0, 500);
  if (erros.length) return { ok: false, erros: [...new Set(erros)] };
  const pedido = {
    jogo,
    jogos_evento: jogosEvento.slice(0, MAX_JOGOS_EVENTO),
    data,
    inicio,
    duracao_horas: duracao,
    local_estado: local.estado,
    local_cidade: local.cidade,
    local_bairro: local.bairro || "",
    local_nome: local.local || "",
    observacao,
  };
  if (!horarioDisponivel(monitor, ocupados, pedido, agora)) {
    return { ok: false, erros: ["Esse horário não está livre. Escolha outro."] };
  }
  return { ok: true, erros: [], pedido };
}

export function statusOcupaHorario(status) {
  return status !== "cancelada" && status !== "expirada";
}

export function normalizarEmail(email) {
  return String(email || "").trim().toLowerCase();
}

export function ehAutoReserva(user, monitor, contas) {
  if (!user || !monitor) return false;
  const ids = [monitor.owner_id, monitor.created_by_id];
  for (const conta of contas || []) if (conta?.id) ids.push(conta.id);
  if (user.id && ids.includes(user.id)) return true;
  const email = normalizarEmail(user.email);
  if (!email) return false;
  const emails = [normalizarEmail(monitor.email)];
  for (const conta of contas || []) {
    const outro = normalizarEmail(conta?.email);
    if (outro) emails.push(outro);
  }
  return emails.includes(email);
}

export function primeiroNome(nome) {
  const token = String(nome || "").trim().replace(/\s+/g, " ").split(" ")[0] || "";
  if (!token) return "Cliente";
  return token.slice(0, 40);
}

export function textoParaPrompt(valor, max = 240) {
  const limite = Number.isFinite(max) && max > 0 ? max : 240;
  return String(valor ?? "")
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/```+/g, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, limite);
}

export function reservaDeveExpirar(reserva, agora) {
  if (!reserva) return false;
  if (reserva.status !== "solicitada" && reserva.status !== "confirmada") return false;
  const ref = dataHoraBrasilia(agora);
  if (/^\d{4}-\d{2}-\d{2}$/.test(reserva.data || "")) {
    if (reserva.data < ref.data) return true;
    if (reserva.data === ref.data) {
      const ini = minutosDoHorario(reserva.inicio);
      if (ini != null && ref.minutos >= ini) return true;
    }
  }
  if (reserva.status === "solicitada" && reserva.created_date) {
    const criada = new Date(reserva.created_date);
    if (!Number.isNaN(criada.getTime())) {
      const instante = agora instanceof Date ? agora : new Date();
      if (instante.getTime() - criada.getTime() >= DIAS_EXPIRACAO * 86400000) return true;
    }
  }
  return false;
}

export function atendimentoComecou(reserva, agora) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(reserva?.data || "")) return false;
  const ref = dataHoraBrasilia(agora);
  if (reserva.data < ref.data) return true;
  if (reserva.data > ref.data) return false;
  const ini = minutosDoHorario(reserva.inicio);
  if (ini == null) return false;
  return ref.minutos >= ini;
}

export function fecharPagamento(reserva, acao) {
  const clientePago = acao === "pagamento_cliente" ? true : !!reserva?.cliente_pago;
  const monitorPago = acao === "pagamento_monitor" ? true : !!reserva?.monitor_pago;
  const patch = {};
  if (acao === "pagamento_cliente") patch.cliente_pago = true;
  if (acao === "pagamento_monitor") patch.monitor_pago = true;
  if (clientePago && monitorPago) patch.status = "paga";
  return patch;
}

export function manterMaisAntiga(lista) {
  const ordenadas = [...(lista || [])].sort((a, b) => {
    const da = String(a?.created_date || "");
    const db = String(b?.created_date || "");
    if (da !== db) return da < db ? -1 : 1;
    return String(a?.id || "").localeCompare(String(b?.id || ""));
  });
  return { manter: ordenadas[0] || null, duplicatas: ordenadas.slice(1) };
}

export function reservaAtiva(reserva) {
  if (!reserva || !statusOcupaHorario(reserva.status)) return false;
  return reserva.status !== "finalizada";
}

export function papelNaReserva(user, reserva) {
  if (!user || !reserva) return null;
  if (reserva.monitor_owner_id && reserva.monitor_owner_id === user.id) return "monitor";
  if (reserva.cliente_id && reserva.cliente_id === user.id) return "cliente";
  if (user.role === "admin") return "admin";
  return null;
}

export function transicaoReserva(reserva, papel, acao, agora) {
  if (!papel) return { error: "Você não participa desta reserva." };
  const status = reserva?.status;
  if (status === "cancelada" || status === "finalizada" || status === "expirada") {
    return { error: "Esta reserva não pode mais ser alterada." };
  }
  if (reservaDeveExpirar(reserva, agora)) {
    return { error: "Esta reserva expirou.", patch: { status: "expirada" } };
  }
  if (acao === "cancelar") {
    return { patch: { status: "cancelada", cliente_pago: false, monitor_pago: false } };
  }
  if (acao === "confirmar") {
    if (papel !== "monitor" && papel !== "admin") return { error: "Só o monitor confirma a reserva." };
    if (status !== "solicitada") return { error: "Esta reserva não está aguardando confirmação." };
    return { patch: { status: "confirmada" } };
  }
  if (acao === "pagamento_cliente") {
    if (papel !== "cliente" && papel !== "admin") return { error: "Só quem reservou confirma o pagamento." };
    if (status !== "confirmada") return { error: "O monitor precisa confirmar a reserva antes do pagamento." };
    if (reserva.cliente_pago && reserva.monitor_pago) return { patch: { status: "paga" } };
    if (reserva.cliente_pago) return { error: "Você já confirmou o pagamento." };
    return { patch: fecharPagamento(reserva, acao) };
  }
  if (acao === "pagamento_monitor") {
    if (papel !== "monitor" && papel !== "admin") return { error: "Só o monitor confirma o recebimento." };
    if (status !== "confirmada") return { error: "Confirme a reserva antes de registrar o pagamento." };
    if (reserva.cliente_pago && reserva.monitor_pago) return { patch: { status: "paga" } };
    if (reserva.monitor_pago) return { error: "Você já confirmou o recebimento." };
    return { patch: fecharPagamento(reserva, acao) };
  }
  if (acao === "finalizar") {
    if (papel !== "monitor" && papel !== "admin") return { error: "Só o monitor finaliza o atendimento." };
    if (status !== "paga") return { error: "A reserva só pode ser finalizada depois que os dois confirmarem o pagamento." };
    if (reserva?.data && !atendimentoComecou(reserva, agora)) {
      return { error: "A reserva só pode ser finalizada no dia, depois do horário de início." };
    }
    return { patch: { status: "finalizada" } };
  }
  return { error: "Ação inválida." };
}

export function acoesReserva(reserva, papel, jaAvaliou, agora) {
  if (!reserva || !papel) return [];
  if (reserva.status === "expirada" || reserva.status === "cancelada") return [];
  if (reservaDeveExpirar(reserva, agora)) return [];
  if (reserva.status === "finalizada") return papel === "cliente" && !jaAvaliou ? ["avaliar"] : [];
  const acoes = [];
  if ((papel === "monitor" || papel === "admin") && reserva.status === "solicitada") acoes.push("confirmar");
  if ((papel === "cliente" || papel === "admin") && reserva.status === "confirmada" && !reserva.cliente_pago) acoes.push("pagamento_cliente");
  if ((papel === "monitor" || papel === "admin") && reserva.status === "confirmada" && !reserva.monitor_pago) acoes.push("pagamento_monitor");
  if ((papel === "monitor" || papel === "admin") && reserva.status === "paga" && (!reserva.data || atendimentoComecou(reserva, agora))) acoes.push("finalizar");
  acoes.push("cancelar");
  return acoes;
}

export function validarAvaliacao(body) {
  const erros = [];
  const bruto = body?.criterios && typeof body.criterios === "object" ? body.criterios : null;
  const criterios = {};
  let nota = Number(body?.nota);
  if (bruto) {
    for (const c of CRITERIOS_AVALIACAO) {
      const n = Number(bruto[c.id]);
      if (!Number.isInteger(n) || n < 1 || n > 5) erros.push(`Dê de 1 a 5 estrelas em “${c.label}”.`);
      else criterios[c.id] = n;
    }
    if (!erros.length) {
      const valores = Object.values(criterios);
      nota = Math.round(valores.reduce((t, n) => t + n, 0) / valores.length);
    }
  } else if (!Number.isInteger(nota) || nota < 1 || nota > 5) {
    erros.push("Dê uma nota de 1 a 5 estrelas.");
  }
  const comentario = String(body?.comentario || "").trim();
  if (comentario.length > 1000) erros.push("A observação pode ter no máximo 1000 caracteres.");
  return { ok: erros.length === 0, erros, nota, criterios, comentario };
}

export function mediaCriterios(avaliacoes) {
  const saida = {};
  for (const c of CRITERIOS_AVALIACAO) {
    const valores = (avaliacoes || []).map((a) => Number(a?.criterios?.[c.id])).filter((n) => n >= 1 && n <= 5);
    if (valores.length) saida[c.id] = Math.round((valores.reduce((t, n) => t + n, 0) / valores.length) * 10) / 10;
  }
  return saida;
}

export function mediaNotas(notas) {
  const validas = (notas || []).map(Number).filter((n) => n >= 1 && n <= 5);
  if (!validas.length) return { nota_media: 0, total_avaliacoes: 0 };
  const media = validas.reduce((s, n) => s + n, 0) / validas.length;
  return { nota_media: Math.round(media * 10) / 10, total_avaliacoes: validas.length };
}

export function filtrarMonitores(lista, filtros = {}) {
  const q = semAcento(filtros.busca).trim();
  const min = filtros.precoMin === "" || filtros.precoMin == null ? null : Number(filtros.precoMin);
  const max = filtros.precoMax === "" || filtros.precoMax == null ? null : Number(filtros.precoMax);
  const notaMin = filtros.notaMin ? Number(filtros.notaMin) : 0;
  return (lista || []).filter((m) => {
    if (m?.publicado === false) return false;
    if (filtros.estado && filtros.estado !== "all") {
      const estados = m.estados?.length ? m.estados : (m.locais || []).map((l) => l.estado);
      if (!estados.includes(filtros.estado)) return false;
    }
    if (filtros.cidade && filtros.cidade !== "all") {
      const cidades = (m.locais || [])
        .filter((l) => !filtros.estado || filtros.estado === "all" || l.estado === filtros.estado)
        .map((l) => l.cidade);
      const alvo = cidades.length ? cidades : (m.cidades || []);
      if (!alvo.some((c) => semAcento(c) === semAcento(filtros.cidade))) return false;
    }
    if (filtros.bairro && filtros.bairro !== "all") {
      const bairros = (m.locais || [])
        .filter((l) => {
          if (filtros.estado && filtros.estado !== "all" && l.estado !== filtros.estado) return false;
          if (filtros.cidade && filtros.cidade !== "all" && semAcento(l.cidade) !== semAcento(filtros.cidade)) return false;
          return true;
        })
        .map((l) => l.bairro);
      const alvo = bairros.length ? bairros : (m.bairros || []);
      if (!alvo.some((b) => semAcento(b) === semAcento(filtros.bairro))) return false;
    }
    if (filtros.jogo && filtros.jogo !== "all") {
      if (!(m.jogos || []).some((j) => semAcento(j) === semAcento(filtros.jogo))) return false;
    }
    if (filtros.estilo && filtros.estilo !== "all") {
      if (!(m.estilos || []).some((e) => semAcento(e) === semAcento(filtros.estilo))) return false;
    }
    if (filtros.servico && filtros.servico !== "all") {
      if (!(m.servicos || []).some((s) => semAcento(s) === semAcento(filtros.servico))) return false;
    }
    if (filtros.tipoEvento && filtros.tipoEvento !== "all") {
      if (!(m.tipos_evento || []).some((t) => semAcento(t) === semAcento(filtros.tipoEvento))) return false;
    }
    if (notaMin) {
      if (!(Number(m.total_avaliacoes) > 0)) return false;
      if ((Number(m.nota_media) || 0) < notaMin) return false;
    }
    const preco = precoReferencia(m);
    if (min != null && Number.isFinite(min) && (preco == null || preco < min)) return false;
    if (max != null && Number.isFinite(max) && (preco == null || preco > max)) return false;
    if (q) {
      const blob = semAcento([
        m.name,
        m.bio,
        ...(m.jogos || []),
        ...(m.estilos || []),
        ...(m.servicos || []),
        ...(m.tipos_evento || []),
        ...(m.cidades || []),
        ...(m.bairros || []),
        ...(m.locais || []).flatMap((l) => [l.cidade, l.bairro, l.local, l.estado]),
      ].filter(Boolean).join(" "));
      if (!blob.includes(q)) return false;
    }
    return true;
  });
}

export function ordenarMonitores(lista, ordem) {
  const copia = [...(lista || [])];
  const nome = (m) => semAcento(m?.name);
  if (ordem === "preco") {
    copia.sort((a, b) => (precoReferencia(a) ?? Infinity) - (precoReferencia(b) ?? Infinity) || nome(a).localeCompare(nome(b), "pt-BR"));
  } else if (ordem === "avaliacoes") {
    copia.sort((a, b) => (Number(b.total_avaliacoes) || 0) - (Number(a.total_avaliacoes) || 0) || (Number(b.nota_media) || 0) - (Number(a.nota_media) || 0) || nome(a).localeCompare(nome(b), "pt-BR"));
  } else {
    copia.sort((a, b) => (Number(b.nota_media) || 0) - (Number(a.nota_media) || 0) || (Number(b.total_avaliacoes) || 0) - (Number(a.total_avaliacoes) || 0) || nome(a).localeCompare(nome(b), "pt-BR"));
  }
  return copia;
}

export function cidadesDosMonitores(lista, estado) {
  const set = new Set();
  for (const m of lista || []) {
    for (const l of m.locais || []) {
      if (estado && estado !== "all" && l.estado !== estado) continue;
      if (l.cidade) set.add(l.cidade);
    }
  }
  return [...set].sort((a, b) => a.localeCompare(b, "pt-BR"));
}

function valoresUnicos(lista, campo) {
  const set = new Map();
  for (const m of lista || []) {
    for (const item of m?.[campo] || []) {
      const chave = semAcento(item);
      if (chave && !set.has(chave)) set.set(chave, item);
    }
  }
  return [...set.values()].sort((a, b) => a.localeCompare(b, "pt-BR"));
}

export function bairrosDosMonitores(lista, estado, cidade) {
  const set = new Set();
  for (const m of lista || []) {
    for (const l of m.locais || []) {
      if (estado && estado !== "all" && l.estado !== estado) continue;
      if (cidade && cidade !== "all" && semAcento(l.cidade) !== semAcento(cidade)) continue;
      if (l.bairro) set.add(l.bairro);
    }
  }
  return [...set].sort((a, b) => a.localeCompare(b, "pt-BR"));
}

export function jogosDosMonitores(lista) {
  return valoresUnicos(lista, "jogos");
}

export function estilosDosMonitores(lista) {
  return valoresUnicos(lista, "estilos");
}

export function servicosDosMonitores(lista) {
  return valoresUnicos(lista, "servicos");
}

export function tiposEventoDosMonitores(lista) {
  return valoresUnicos(lista, "tipos_evento");
}

export function distribuicaoNotas(avaliacoes) {
  const contagem = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  for (const a of avaliacoes || []) {
    const n = Number(a?.nota);
    if (contagem[n] != null) contagem[n] += 1;
  }
  return contagem;
}
