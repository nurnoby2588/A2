import type { RequestHandler } from "express";
import sendResponse from "../../utils/sendResponse";
import { bookingService } from "./booking.service";
import { AppError } from "../../utils/AppError";
import { idParamsSchema } from "../event/event.validation";

const createBooking: RequestHandler = async (req, res, next): Promise<void> => {
  try {
    const user_id = req.user?.id;
    if (!user_id) throw new AppError(401, "Unauthorized");
    const result = await bookingService.createBookingIntoDB(req.body, user_id);
    sendResponse.created(res, "Tickets booked successfully", result);
  } catch (error) {
    next(error);
  }
};

const getAllBooking: RequestHandler = async (req, res, next): Promise<void> => {
  try {
    const attendee_id = req.user?.id;
    if (!attendee_id) throw new AppError(401, "Unauthorized");
    const result = await bookingService.getAllBookingFromDB(attendee_id);
    sendResponse.success(res, "Bookings retrieved successfully", result);
  } catch (error) {
    next(error);
  }
};

const cancelBooking: RequestHandler = async (req, res, next): Promise<void> => {
  try {
    const { id } = idParamsSchema.parse(req.params);
    const user_id = req.user?.id;
    if (!user_id) throw new AppError(401, "Unauthorized");

    const result = await bookingService.cancelBookingIntoDB(id, user_id);
    sendResponse.success(res, "Booking cancelled successfully", result);
  } catch (error) {
    next(error);
  }
};

export const bookingController = {
  createBooking,
  getAllBooking,
  cancelBooking
};
