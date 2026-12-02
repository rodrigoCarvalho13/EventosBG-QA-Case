import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';

const dayLabels = {
  domingo: "Domingos",
  segunda: "Segundas",
  terca: "Terças",
  quarta: "Quartas",
  quinta: "Quintas",
  sexta: "Sextas",
  sabado: "Sábados",
};

function buildSchedule(dayOfWeek, eventDate, startTime, eventEndDate?) {
  let schedule = "";
  if (dayOfWeek) {
    schedule = `${dayLabels[dayOfWeek] || dayOfWeek}`;
  } else if (eventDate) {
    const br = (iso) => { const p = String(iso).split("-"); return p.length === 3 ? `${p[2]}/${p[1]}/${p[0]}` : String(iso); };
    schedule = br(eventDate);
    if (eventEndDate && eventEndDate > eventDate) schedule += ` a ${br(eventEndDate)}`;
  }
  if (startTime) {
    schedule = schedule ? `${schedule} às ${startTime}` : `Às ${startTime}`;
  }
  return schedule || "Confira no app";
}

export default async function(req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const body = await req.json();
    const {
      evento_id,
      loja_id,
      title,
      loja_name,
      event_date,
      event_end_date,
      start_time,
      day_of_week,
    } = body || {};

    if (!loja_id) {
      return Response.json({ skipped: true, reason: "no loja_id" });
    }

    const seguidores = await base44.asServiceRole.entities.Seguindo.filter(
      { loja_id },
      { limit: 500 }
    );
    const items = seguidores.items || [];
    if (items.length === 0) {
      return Response.json({ notified: 0 });
    }

    // Fetch follower emails from User entity (batched)
    const userIds = items.map((s) => s.created_by_id).filter(Boolean);
    const users = {};
    for (let i = 0; i < userIds.length; i += 6) {
      const batch = userIds.slice(i, i + 6);
      const results = await Promise.allSettled(
        batch.map((uid) => base44.asServiceRole.entities.User.get(uid))
      );
      results.forEach((r, idx) => {
        if (r.status === "fulfilled" && r.value?.email) {
          users[batch[idx]] = { email: r.value.email, name: r.value.full_name };
        }
      });
    }

    // Link com o nome do evento na URL; sem slug (evento antigo), cai no id.
    const eventoAtual = await base44.asServiceRole.entities.Programacao.get(evento_id).catch(() => null);
    const eventUrl = `https://eventosboardgame.com/eventos/${eventoAtual?.slug || evento_id}`;
    const scheduleStr = buildSchedule(day_of_week, event_date, start_time, event_end_date);
    const pushTitle = `Novo evento em ${loja_name || "sua loja favorita"}`;
    const pushContent = `${title || "Novo evento"}${scheduleStr ? " — " + scheduleStr : ""}`;

    let pushSent = 0;
    let emailSent = 0;

    for (let i = 0; i < items.length; i += 6) {
      const batch = items.slice(i, i + 6);
      await Promise.allSettled(
        batch.map(async (s) => {
          const userInfo = users[s.created_by_id];

          // Push notification (requires native mobile build with push credentials)
          try {
            await base44.asServiceRole.integrations.Core.SendPushNotification({
              user_id: s.created_by_id,
              title: pushTitle,
              content: pushContent,
              action_label: "Ver evento",
              action_url: eventUrl,
            });
            pushSent++;
          } catch (e) {
            // Push fails silently if no native build — email is the fallback
          }

          // Email notification
          if (userInfo?.email) {
            try {
              await base44.asServiceRole.integrations.Core.SendEmail({
                to: userInfo.email,
                template_name: "NovoEventoSeguidor",
                variables: {
                  first_name: userInfo.name || "Seguidor",
                  event_title: title || "Novo evento",
                  loja_name: loja_name || "sua loja favorita",
                  event_schedule: scheduleStr,
                  event_url: eventUrl,
                },
              });
              emailSent++;
            } catch (e) {
              // Email may fail for non-registered addresses or domain issues
            }
          }
        })
      );
    }

    // OneSignal web push — atinge todos os navegadores que seguem esta loja (tag por dispositivo)
    let webPushSent = 0;
    try {
      const osAppId = process.env.ONESIGNAL_APP_ID;
      const osKey = process.env.ONESIGNAL_REST_API_KEY;
      if (osAppId && osKey && loja_id) {
        const res = await fetch("https://api.onesignal.com/notifications", {
          method: "POST",
          headers: {
            "Content-Type": "application/json; charset=utf-8",
            Authorization: `Key ${osKey}`,
          },
          body: JSON.stringify({
            app_id: osAppId,
            target_channel: "push",
            headings: { en: pushTitle, pt: pushTitle },
            contents: { en: pushContent, pt: pushContent },
            url: eventUrl,
            filters: [
              { field: "tag", key: `follows_${loja_id}`, relation: "=", value: "1" },
            ],
          }),
        });
        if (res.ok) webPushSent = 1;
      }
    } catch (e) {
      // web push falha silenciosamente
    }

    return Response.json({
      notified: items.length,
      push: pushSent,
      email: emailSent,
      web_push: webPushSent,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}