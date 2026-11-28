import type { IBookingPayload } from "./booking.validation";
import type { IBooking, IBookingResponse } from "./booking.interface";
import { bookingRepository } from "./booking.repository";
import { AppError } from "../../utils/AppError";

const createBookingIntoDB = async (
  payload: IBookingPayload,
  user_id: number,
): Promise<IBooking> => {
  const { event_id, tickets_booked } = payload;
  const existingEvent = await bookingRepository.findEventById(event_id);
  if (!existingEvent) throw new AppError(404, "Event not found");
  if (existingEvent.organizer_id === user_id) {
    throw new AppError(403, "organizers cannot book their own events");
  }
  if (existingEvent.date.getTime() < Date.now())
    throw new AppError(400, "This Event has already passed");

  if (existingEvent.available_seats < tickets_booked) {
    throw new AppError(400, "Insufficient seats");
  }
  const total_price = Number(existingEvent.price) * tickets_booked;

  const booking = await bookingRepository.recordBooking(
    event_id,
    tickets_booked,
    user_id,
    total_price,
  );
  if (!booking) throw new AppError(400, "Insufficient seats for this event");

  return booking;
};

const getAllBookingFromDB = async (
  attendee_id: number,
): Promise<IBookingResponse[]> => {
  const result = await bookingRepository.find(attendee_id);
  return result;
};

const cancelBookingIntoDB = async (
  id: number,
  user_id: number,
): Promise<IBooking> => {
  const existing = await bookingRepository.findById(id);
  if (!existing) throw new AppError(404, "Booking not found");
  if (existing.attendee_id !== user_id)
    throw new AppError(403, "You are not able to access other booking");
  if (existing.status === "cancelled")
    throw new AppError(409, "This booking already cancelled");
  const event = await bookingRepository.findEventById(existing.event_id);
  if (event && event.date.getTime() < Date.now())
    throw new AppError(400, "This Event has already passed");
  const result = await bookingRepository.updateBooking(id);
  if (!result) throw new AppError(409, "This booking is already cancelled");
  return result;
};

export const bookingService = {
  createBookingIntoDB,
  getAllBookingFromDB,
  cancelBookingIntoDB,
};
