import * as paymentService from "./payment.service.js";

function handlePaymentError(res, error) {
  const status = error?.statusCode || 500;
  return res.status(status).json({
    success: false,
    message: status === 500 ? "Request failed. Please retry." : error?.message || "Payment error",
  });
}

export async function processPaymentHandler(req, res) {
  try {
    const result = await paymentService.processPayment(req.user, req.body ?? {});
    return res.status(200).json({
      success: true,
      data: result,
      message: result.booking.status === "pending" ? "Share received. Waiting for the group." : "Payment processed and booking confirmed",
    });
  } catch (error) {
    return handlePaymentError(res, error);
  }
}

export async function getAllPayments(_req, res) {
  try {
    const payments = await paymentService.listAllPayments();
    return res.status(200).json({
      success: true,
      data: payments,
    });
  } catch (error) {
    return handlePaymentError(res, error);
  }
}

export async function getMyPayments(req, res) {
  try {
    const payments = await paymentService.listUserPayments(req.user.id);
    return res.status(200).json({
      success: true,
      data: payments,
    });
  } catch (error) {
    return handlePaymentError(res, error);
  }
}
