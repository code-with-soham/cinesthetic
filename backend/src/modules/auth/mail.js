import nodemailer from "nodemailer";

const value = key => process.env[key]?.trim() || "";

function mailSettings() {
  const from = value("OTP_FROM");
  const resend = value("RESEND_API_KEY");
  const brevo = value("BREVO_API_KEY");
  if (resend || brevo) {
    // Do not silently switch providers or send to both if configuration is ambiguous.
    if (resend && brevo || !/^[^\s<>@,;]+@[^\s<>@,;]+\.[^\s<>@,;]+$/.test(from)) return null;
    return { provider: resend ? "resend" : "brevo", key: resend || brevo, from };
  }
  const host = value("SMTP_HOST");
  const user = value("SMTP_USER");
  const pass = value("SMTP_PASS");
  const port = Number(value("SMTP_PORT") || "587");
  if (!host || !user || !pass || !Number.isInteger(port) || port < 1 || port > 65535) return null;
  return { provider: "smtp", from: value("SMTP_FROM") || user, host, user, pass, port };
}

export const emailReady = () => Boolean(mailSettings());

export async function deliverCode(email, code) {
  const config = mailSettings();
  if (!config) throw new Error("Email delivery unavailable");
  const { provider, from, key } = config;
  const subject = "Your CINESTHETIC verification code";
  const text = "Your CINESTHETIC code is " + code + ". It expires in five minutes. Never share it with anyone. Ignore this email if you did not request it.";
  if (provider === "smtp") {
    const { host, port, user, pass } = config;
    const mailer = nodemailer.createTransport({
      host, port, secure: port === 465, requireTLS: true, auth: { user, pass },
      connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 15000,
    });
    await mailer.sendMail({ from, to: { address: email }, subject, text });
    return;
  }

  const resend = provider === "resend";
  const url = resend ? "https://api.resend.com/emails" : "https://api.brevo.com/v3/smtp/email";
  const auth = resend ? { Authorization: "Bearer " + key } : { "api-key": key };
  const message = resend
    ? { from: "CINESTHETIC <" + from + ">", to: [email], subject, text }
    : { sender: { email: from, name: "CINESTHETIC" }, to: [{ email }], subject, textContent: text };
  const response = await fetch(url, {
    method: "POST", redirect: "error", signal: AbortSignal.timeout(12000),
    headers: { ...auth, "Content-Type": "application/json" },
    body: JSON.stringify(message),
  });
  if (!response.ok) throw new Error("Mail service rejected the message");
  const result = await response.json();
  if (!(resend ? result.id : result.messageId)) throw new Error("Delivery was not accepted");
}
