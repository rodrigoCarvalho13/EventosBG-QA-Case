import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { secrets } from 'base44:runtime';

const dayLabels = {
  domingo: "Domingo",
  segunda: "Segunda-feira",
  terca: "Terça-feira",
  quarta: "Quarta-feira",
  quinta: "Quinta-feira",
  sexta: "Sexta-feira",
  sabado: "Sábado",
};

function formatDate(iso) {
  if (!iso) return "";
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" });
}

function buildQuando(evento) {
  const horario = evento.start_time
    ? ` às ${evento.start_time}${evento.end_time ? `–${evento.end_time}` : ""}`
    : "";
  if (evento.recurrence_type === "fixa") {
    return (dayLabels[evento.day_of_week] || "Recorrente") + horario;
  }
  const fim = evento.event_end_date && evento.event_end_date > evento.event_date ? evento.event_end_date : null;
  if (fim) return `${formatDate(evento.event_date)} a ${formatDate(fim)}` + horario + (horario ? " (todos os dias)" : "");
  return formatDate(evento.event_date) + horario;
}

export default async function(req) {
  try {
    const webhookUrl = secrets.get("DISCORD_WEBHOOK_URL");
    if (!webhookUrl) {
      return Response.json({ error: "DISCORD_WEBHOOK_URL não configurado" }, { status: 500 });
    }

    const body = await req.json().catch(() => ({}));
    const eventoId = body.evento_id;
    if (!eventoId) {
      return Response.json({ error: "evento_id é obrigatório" }, { status: 400 });
    }

    const base44 = createClientFromRequest(req);
    const evento = await base44.asServiceRole.entities.Programacao.get(eventoId);
    if (!evento) {
      return Response.json({ error: "Evento não encontrado" }, { status: 404 });
    }
    if (evento.status !== "approved") {
      return Response.json({ skipped: "Evento não está aprovado" });
    }

    const local = evento.loja_name || evento.location_name || "Local a definir";
    const description = (evento.description || "").slice(0, 500);

    const embed = {
      title: `🎲 ${evento.title}`,
      color: 13943863, // dourado #D4A537
      fields: [
        { name: "📅 Quando", value: buildQuando(evento), inline: false },
        { name: "📍 Local", value: local, inline: false },
      ],
      footer: { text: "eventosboardgame.com" },
      timestamp: new Date().toISOString(),
    };
    if (description) embed.description = description;
    if (evento.contact) embed.fields.push({ name: "📞 Contato", value: evento.contact, inline: false });
    if (evento.photo_url) embed.image = { url: evento.photo_url };

    const res = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: "Eventos Board Game",
        content: "🎲 **Novo evento aprovado na programação!**",
        embeds: [embed],
      }),
      signal: AbortSignal.timeout(15000),
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      return Response.json({ error: `Discord retornou ${res.status}`, details: text }, { status: 502 });
    }
    return Response.json({ ok: true });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}