import { conviteDisponivel, exigeConvite, normalizarCodigo } from "./convites.js";

export async function getEventoInscricaoStatus(base44, eventoId) {
  const evento = await base44.asServiceRole.entities.Programacao.get(eventoId);
  if (!evento) return { notFound: true };
  const count = await base44.asServiceRole.entities.Inscricao.count({ evento_id: eventoId });
  const hasVagas = !!evento.has_vagas;
  const vagas = hasVagas ? Number(evento.vagas) || 0 : null;
  return {
    evento,
    count,
    has_vagas: hasVagas,
    vagas,
    full: hasVagas && count >= vagas,
    available: hasVagas ? Math.max(0, vagas - count) : null,
  };
}

export async function createInscricao(base44, { evento_id, name, email, phone, codigo }) {
  const status = await getEventoInscricaoStatus(base44, evento_id);
  if (status.notFound) throw new Error("Evento não encontrado");
  if (status.evento.status !== "approved") {
    throw new Error("Evento não disponível para inscrição");
  }
  if (status.evento.tem_inscricao === false) {
    throw new Error("Este evento não tem inscrição: é só aparecer");
  }
  if (status.evento.inscricao_tipo === "link") {
    throw new Error("A inscrição deste evento é feita pelo link externo");
  }
  const existing = await base44.asServiceRole.entities.Inscricao.filter(
    { evento_id, email: email.trim().toLowerCase() },
    { limit: 1 }
  );
  if ((existing.items || []).length > 0) return { duplicate: true };
  if (status.full) return { full: true };

  const db = base44.asServiceRole.entities;
  const nome = name.trim();
  const mail = email.trim().toLowerCase();
  let convite = null;
  const marca = crypto.randomUUID();
  if (exigeConvite(status.evento)) {
    const normalizado = normalizarCodigo(codigo);
    if (!normalizado) return { codigo_invalido: true };
    const achados = await db.CodigoConvite.filter({ codigo: normalizado }, { limit: 5 });
    const registro = (achados.items || []).find((c) => conviteDisponivel(c, evento_id));
    if (!registro) return { codigo_invalido: true };
    // Reserva o código antes de inscrever; se outra pessoa reservou junto, só a última gravação fica com ele.
    await db.CodigoConvite.update(registro.id, {
      usado: true,
      reserva: marca,
      usado_por_nome: nome,
      usado_por_email: mail,
      usado_em: new Date().toISOString(),
    });
    const atual = await db.CodigoConvite.get(registro.id);
    if (atual?.reserva !== marca) return { codigo_invalido: true };
    convite = registro;
  }

  try {
    await db.Inscricao.create({
      evento_id,
      evento_title: status.evento.title,
      evento_owner_id: status.evento.created_by_id,
      name: nome,
      email: mail,
      phone: (phone || "").trim(),
      ...(convite ? { codigo_convite: convite.codigo } : {}),
    });
  } catch (erro) {
    if (convite) {
      await db.CodigoConvite.update(convite.id, {
        usado: false,
        reserva: "",
        usado_por_nome: "",
        usado_por_email: "",
        usado_em: "",
      }).catch(() => null);
    }
    throw erro;
  }
  return { ok: true };
}