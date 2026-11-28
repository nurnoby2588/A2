import type { IEventPayload, TUpdateEventPayload } from "./event.validation";
import type { IEvent, TSingleEventResponse } from "./event.interface";
import { eventRepository } from "./event.repository";
import { AppError } from "../../utils/AppError";

const createEventIntoDB = async (
  payload: IEventPayload,
  userId: number,
): Promise<IEvent> => {
  const { title, description, category, date, location, total_seats, price } =
    payload;
  const available_seats = total_seats;
  const organizer_id = userId;
  const result = await eventRepository.create(
    title,
    description,
    category,
    date,
    location,
    total_seats,
    available_seats,
    price,
    organizer_id,
  );

  return result;
};

const getAllEventFromDB = async (search?: string): Promise<IEvent[]> => {
  const result = await eventRepository.find(search);
  return result;
};

const getEventByIdFromDB = async (
  id: number,
): Promise<TSingleEventResponse> => {
  const result = await eventRepository.findById(id);
  if (!result) throw new AppError(404, "event not found");
  return result;
};

const updateEventByIdIntoDB = async (
  id: number,
  organizer_id: number,
  payload: TUpdateEventPayload,
): Promise<IEvent> => {
  const { category, date, description, location, price, title, total_seats } =
    payload;

  const existing = await eventRepository.findById(id);
  if (!existing) throw new AppError(404, "event not found");
  if (existing.organizer_id !== organizer_id) {
    throw new AppError(403, "Your are not owner of event");
  }
  const sold = await eventRepository.countTicketBook(id);

  if (total_seats !== undefined && total_seats < sold) {
    throw new AppError(
      400,
      "New total can't be small then ticket already sold",
    );
  }
  const available_seats =
    total_seats !== undefined ? total_seats - sold : existing.available_seats;

  const result = await eventRepository.updateOne(
    id,
    organizer_id,
    category,
    date,
    description,
    location,
    price,
    title,
    total_seats,
    available_seats,
  );
  if (!result) throw new AppError(404, "Event not found");
  return result;
};

const deleteEventIntoDB = async (id: number, userId: number): Promise<void> => {
  const existing = await eventRepository.findById(id);

  if (!existing) throw new AppError(404, "Event not found");

  if (existing.organizer_id !== userId)
    throw new AppError(403, "Your are not owner of event");

  const hasConfirmBooking = await eventRepository.hasConfirmBookingById(id);
  if (hasConfirmBooking)
    throw new AppError(400, "Confirm booking is not delete able");

  const isDelete = await eventRepository.deleteOne(id);
  if (!isDelete) {
    throw new AppError(404, "Event not found");
  }
};

export const eventService = {
  createEventIntoDB,
  getAllEventFromDB,
  getEventByIdFromDB,
  updateEventByIdIntoDB,
  deleteEventIntoDB,
};
