export const CAMPOS_CONTATO = ["whatsapp", "instagram", "email"];

export const TEXTO_CONTATO_APOS_CONFIRMACAO = "O contato aparece após a confirmação da reserva.";

export function linkWhatsapp(numero) {
  const d = String(numero || "").replace(/\D/g, "");
  if (d.length < 10 || d.length > 15) return null;
  const com = d.startsWith("55") && d.length >= 12 ? d : `55${d}`;
  return `https://wa.me/${com}`;
}

export function linkInstagram(valor) {
  const h = String(valor || "").trim();
  if (!h) return null;
  if (/^https?:\/\//i.test(h)) return h;
  return `https://www.instagram.com/${h.replace(/^@/, "")}/`;
}

export function validarContato(body) {
  const erros = [];
  const whatsapp = String(body?.whatsapp || "").trim();
  const instagram = String(body?.instagram || "").trim();
  const email = String(body?.email || "").trim().toLowerCase();
  const zapOk = !!linkWhatsapp(whatsapp);
  const igOk = instagram.length >= 2 && instagram.length <= 80;
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  if (whatsapp && !zapOk) erros.push("O WhatsApp precisa ter DDD e número.");
  if (email && !emailOk) erros.push("O e-mail de contato não é válido.");
  if (!zapOk && !igOk && !emailOk) erros.push("Informe pelo menos um contato: WhatsApp, Instagram ou e-mail.");
  return {
    erros,
    contato: {
      whatsapp: zapOk ? whatsapp : "",
      instagram: igOk ? instagram : "",
      email: emailOk ? email : "",
    },
  };
}

export function contatoVisivel(origem) {
  return {
    whatsapp: origem?.whatsapp || "",
    instagram: origem?.instagram || "",
    email: origem?.email || "",
  };
}

export function reservaLiberaContato(status) {
  return status === "confirmada" || status === "paga" || status === "finalizada";
}

export function podeVerContato({ user, monitor, reserva }) {
  if (!user || !monitor) return false;
  if (user.role === "admin") return true;
  if (user.id && (user.id === monitor.owner_id || user.id === monitor.created_by_id)) return true;
  if (!reserva || reserva.cliente_id !== user.id) return false;
  if (reserva.monitor_id && monitor.id && reserva.monitor_id !== monitor.id) return false;
  return reservaLiberaContato(reserva.status);
}

export function dadosPessoaisVisiveis(monitor) {
  return {
    idade: monitor?.idade,
    genero: monitor?.genero || "",
  };
}
