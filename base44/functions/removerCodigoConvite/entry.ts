import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch(() => null);
    if (!user) return Response.json({ error: "Entre na sua conta." }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const db = base44.asServiceRole.entities;
    const convite = body.id ? await db.CodigoConvite.get(body.id).catch(() => null) : null;
    if (!convite) return Response.json({ error: "Código não encontrado." }, { status: 404 });
    if (convite.evento_owner_id !== user.id && user.role !== "admin") {
      return Response.json({ error: "Só o dono do evento remove códigos." }, { status: 403 });
    }
    if (convite.usado) return Response.json({ error: "Código já usado não pode ser removido." }, { status: 400 });
    await db.CodigoConvite.delete(convite.id);
    return Response.json({ ok: true });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
