import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { createInscricao } from "../../shared/inscricoes.ts";

export default async function(req) {
  try {
    const body = await req.json().catch(() => ({}));
    const { evento_id, name, email, phone, codigo } = body;
    if (!evento_id || !name || !email) {
      return Response.json(
        { error: "evento_id, name e email são obrigatórios" },
        { status: 400 }
      );
    }
    const base44 = createClientFromRequest(req);
    const result = await createInscricao(base44, { evento_id, name, email, phone, codigo });
    return Response.json(result);
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}