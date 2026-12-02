import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';

// Mensagens de suporte (com ou sem conta). Roda no servidor para que só admins
// consigam ler o que foi enviado, e para limitar o tamanho dos campos.
export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const body = await req.json().catch(() => ({}));
    const nome = String(body.nome || "").trim().slice(0, 120);
    const email = String(body.email || "").trim().slice(0, 200);
    const assunto = String(body.assunto || "").trim().slice(0, 200);
    const mensagem = String(body.mensagem || "").trim().slice(0, 4000);
    if (!nome || !email || !mensagem) {
      return Response.json({ error: "Preencha nome, e-mail e mensagem." }, { status: 400 });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return Response.json({ error: "Informe um e-mail válido." }, { status: 400 });
    }
    const user = await base44.auth.me().catch(() => null);
    await base44.asServiceRole.entities.Suporte.create({
      nome, email, assunto, mensagem, autor_id: user?.id || "", resolvido: false,
    });
    return Response.json({ ok: true });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
