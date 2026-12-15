import { createHmac, timingSafeEqual } from "node:crypto";

export function paymentError(message, statusCode = 409) {
  return Object.assign(new Error(message), { statusCode, expose: true });
}

export function hasTestKeys() {
  const key = process.env.RAZORPAY_KEY_ID?.trim();
  return /^rzp_test_[a-zA-Z0-9]+$/.test(key || "") && Boolean(process.env.RAZORPAY_KEY_SECRET?.trim());
}

export function testKey() {
  if (!hasTestKeys()) {
    throw paymentError("Razorpay test keys are missing. Configure the backend before checkout.", 503);
  }
  return process.env.RAZORPAY_KEY_ID.trim();
}

export function checkSignature(message, signature, secret) {
  if (!secret || typeof signature !== "string" || !/^[a-f0-9]{64}$/i.test(signature)) return false;
  const expected = createHmac("sha256", secret).update(message).digest();
  return timingSafeEqual(expected, Buffer.from(signature, "hex"));
}

export async function gateway(path, body, headers = {}) {
  const credentials = testKey() + ":" + process.env.RAZORPAY_KEY_SECRET.trim();
  let response;
  try {
    response = await fetch("https://api.razorpay.com/v1/" + path, {
      method: body ? "POST" : "GET",
      headers: {
        Authorization: "Basic " + Buffer.from(credentials).toString("base64"),
        "Content-Type": "application/json",
        ...headers,
      },
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(12000),
    });
    if (response.ok) return await response.json();
  } catch {
    throw paymentError("Razorpay could not be reached. Retry to check payment status.", 502);
  }
  throw paymentError(response.status === 401
    ? "Razorpay rejected the test credentials."
    : "Razorpay could not complete this request. Retry or check the test dashboard.", 502);
}

export async function refundPayment(payment) {
  const id = payment.transactionReference;
  // Pre-integration bookings never went through a gateway.
  if (!id.startsWith("pay_")) return { status: "refunded" };
  const refund = await gateway("payments/" + id + "/refund", {
    amount: Math.round(payment.amount * 100),
    speed: "normal",
  }, { "X-Refund-Idempotency": "refund-" + id });
  if (!refund.id || refund.payment_id !== id || !["pending", "processed"].includes(refund.status)) {
    throw paymentError("Refund not accepted. Please retry.", 502);
  }
  return { refundId: refund.id, status: refund.status === "processed" ? "refunded" : "refund_pending" };
}
