import { afterEach, beforeEach, expect, it, vi } from "vitest";
import nodemailer from "nodemailer";
import { deliverCode, emailReady } from "../../src/modules/auth/mail.js";

const recipient = "customer@example.org";
const sender = "otp@example.org";

beforeEach(() => {
  for (const key of ["SMTP_HOST", "SMTP_USER", "SMTP_PASS", "OTP_FROM", "RESEND_API_KEY", "BREVO_API_KEY"]) vi.stubEnv(key, "");
  vi.stubGlobal("fetch", vi.fn());
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it("requires one provider and a valid sender", () => {
  expect(emailReady()).toBe(false);
  vi.stubEnv("RESEND_API_KEY", "test-only");
  expect(emailReady()).toBe(false);
  vi.stubEnv("OTP_FROM", sender);
  expect(emailReady()).toBe(true);
  vi.stubEnv("BREVO_API_KEY", "other-test");
  expect(emailReady()).toBe(false);
});

it.each(["RESEND", "BREVO"])("sends a single OTP over HTTPS via %s", async provider => {
  vi.stubEnv(provider + "_API_KEY", "test-only");
  vi.stubEnv("OTP_FROM", sender);
  const resend = provider === "RESEND";
  fetch.mockResolvedValueOnce(Response.json(resend ? { id: "accepted" } : { messageId: "accepted" }));
  await deliverCode(recipient, "012345");
  expect(fetch).toHaveBeenCalledTimes(1);
  const [url, opts] = fetch.mock.calls[0];
  expect(url).toBe(resend ? "https://api.resend.com/emails" : "https://api.brevo.com/v3/smtp/email");
  expect(opts.headers[resend ? "Authorization" : "api-key"]).toBe(resend ? "Bearer test-only" : "test-only");
  const body = JSON.parse(opts.body);
  expect(body.to).toEqual(resend ? [recipient] : [{ email: recipient }]);
  expect(body.text || body.textContent).toContain("012345");
  const html = resend ? body.html : body.htmlContent;
  expect(html).toContain(">012345</td>");
  expect(html).toContain("5 minutes");
  expect(html).toContain("Never share");
  expect(html).toContain("https://cinesthetic.vercel.app/cinema-mail.jpg");
  expect(html).not.toContain(recipient);
  expect(body.subject).not.toContain("012345");
  expect(opts.body).not.toContain("test-only");
  expect(opts.redirect).toBe("error");
});

it("treats rejected or unacknowledged messages as failed", async () => {
  vi.stubEnv("BREVO_API_KEY", "test-only");
  vi.stubEnv("OTP_FROM", sender);
  fetch.mockResolvedValueOnce(new Response("", { status: 401 })).mockResolvedValueOnce(Response.json({}));
  await expect(deliverCode(recipient, "001100")).rejects.toThrow(/rejected/);
  await expect(deliverCode(recipient, "001100")).rejects.toThrow(/not accepted/);
});

it("sends the same selectable code and fallback text over SMTP", async () => {
  for (const key of ["SMTP_HOST", "SMTP_USER", "SMTP_PASS"]) vi.stubEnv(key, "test");
  vi.stubEnv("SMTP_PORT", "587");
  const sendMail = vi.fn().mockResolvedValue({});
  vi.spyOn(nodemailer, "createTransport").mockReturnValue({ sendMail });
  await deliverCode(recipient, "001245");
  expect(sendMail).toHaveBeenCalledWith(expect.objectContaining({
    html: expect.stringContaining(">001245</td>"),
    text: expect.stringContaining("001245"),
    subject: "Your CINESTHETIC verification code",
  }));
  expect(fetch).not.toHaveBeenCalled();
});

it("rejects invalid code input before rendering or sending", async () => {
  vi.stubEnv("BREVO_API_KEY", "test-only");
  vi.stubEnv("OTP_FROM", sender);
  await expect(deliverCode(recipient, "<b>123456</b>")).rejects.toThrow(/Invalid verification code/);
  expect(fetch).not.toHaveBeenCalled();
});
