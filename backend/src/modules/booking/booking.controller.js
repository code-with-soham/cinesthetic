import * as bookingService from "./booking.service.js";

function handleBookingError(res, error) {
  const status = error?.statusCode || 500;
  return res.status(status).json({
    success: false,
    message: status === 500 ? "Request failed. Please retry." : error?.message || "Booking request failed",
  });
}

export async function createBooking(req, res) {
  try {
    const booking = await bookingService.createBooking(req.user.id, req.body ?? {});
    return res.status(201).json({
      success: true,
      data: booking,
      message: "Booking created",
    });
  } catch (error) {
    return handleBookingError(res, error);
  }
}

export async function getMyBookings(req, res) {
  try {
    const bookings = await bookingService.getUserBookings(req.user.id);
    return res.status(200).json({
      success: true,
      data: bookings,
    });
  } catch (error) {
    return handleBookingError(res, error);
  }
}

export async function getAllBookings(_req, res) {
  try {
    const bookings = await bookingService.getAllBookings();
    return res.status(200).json({
      success: true,
      data: bookings,
    });
  } catch (error) {
    return handleBookingError(res, error);
  }
}

export async function getBookingById(req, res) {
  try {
    const booking = await bookingService.getBookingById(req.params.id, req.user);
    return res.status(200).json({
      success: true,
      data: booking,
    });
  } catch (error) {
    return handleBookingError(res, error);
  }
}

export async function cancelBooking(req, res) {
  try {
    const booking = await bookingService.cancelBooking(req.params.id, req.user);
    return res.status(200).json({
      success: true,
      data: booking,
      message: "Booking cancelled",
    });
  } catch (error) {
    return handleBookingError(res, error);
  }
}
