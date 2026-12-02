import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { listarTudo } from "../../shared/paginar.js";
import { manterMaisAntiga, mediaCriterios, mediaNotas, primeiroNome, validarAvaliacao } from "../../shared/monitores.js";

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch(() => null);
    if (!user) return Response.json({ error: "Entre na sua conta para avaliar." }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const db = base44.asServiceRole.entities;
    const reserva = body.reserva_id ? await db.ReservaMonitor.get(body.reserva_id).catch(() => null) : null;
    if (!reserva) return Response.json({ error: "Reserva não encontrada." }, { status: 404 });
    if (reserva.cliente_id !== user.id) {
      return Response.json({ error: "Só o cliente desta reserva pode avaliar." }, { status: 403 });
    }
    if (reserva.status !== "finalizada") {
      return Response.json({ error: "A avaliação fica disponível depois que o atendimento é finalizado." }, { status: 400 });
    }

    const checagem = validarAvaliacao(body);
    if (!checagem.ok) return Response.json({ error: checagem.erros[0], erros: checagem.erros }, { status: 400 });

    const antes = await listarTudo(db.AvaliacaoMonitor, { reserva_id: reserva.id }, { limit: 20 });
    if (antes.length) {
      return Response.json({ error: "Esta reserva já foi avaliada." }, { status: 400 });
    }

    const criada = await db.AvaliacaoMonitor.create({
      monitor_id: reserva.monitor_id,
      reserva_id: reserva.id,
      cliente_nome: primeiroNome(user.full_name || reserva.cliente_nome),
      nota: checagem.nota,
      criterios: checagem.criterios,
      comentario: checagem.comentario,
    });

    const daReserva = await listarTudo(db.AvaliacaoMonitor, { reserva_id: reserva.id }, { limit: 20 });
    const escolha = manterMaisAntiga(daReserva.length ? daReserva : [criada]);
    for (const extra of escolha.duplicatas) {
      await db.AvaliacaoMonitor.delete(extra.id).catch(() => null);
    }
    const avaliacao = escolha.manter || criada;

    const todas = await listarTudo(db.AvaliacaoMonitor, { monitor_id: reserva.monitor_id }, { limit: 200, fields: ["nota", "criterios"] });
    const media = mediaNotas(todas.map((a) => a.nota));
    await db.Monitor.update(reserva.monitor_id, { ...media, criterios_media: mediaCriterios(todas) }).catch(() => null);

    return Response.json({ avaliacao, ...media });
  } catch (error) {
    return Response.json({ error: error.message || "Não foi possível enviar a avaliação." }, { status: 500 });
  }
}
