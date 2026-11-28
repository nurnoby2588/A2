import type { RequestHandler } from "express";
import sendResponse from "../../utils/sendResponse";
import { eventService } from "./event.service";
import { AppError } from "../../utils/AppError";
import { idParamsSchema } from "./event.validation";

const createEvent: RequestHandler = async (req, res, next): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) throw new AppError(401, "Unauthorized");
    const result = await eventService.createEventIntoDB(req.body, userId);
    sendResponse.created(res, "Event created successfully", result);
  } catch (error) {
    next(error);
  }
};
const getAllEvent: RequestHandler = async (req, res, next): Promise<void> => {
  try {
    const rawSearch = req.query.search;
    const search = typeof rawSearch === "string" ? rawSearch : undefined;

    const result = await eventService.getAllEventFromDB(search);
    sendResponse.success(res, "Events retrieved successfully", result);
  } catch (error) {
    next(error);
  }
};

const getEventById: RequestHandler = async (req, res, next): Promise<void> => {
  try {
    const { id } = idParamsSchema.parse(req.params);
    const result = await eventService.getEventByIdFromDB(id);
    sendResponse.success(res, "Event retrieved successfully", result);
  } catch (error) {
    next(error);
  }
};

const updateEventById: RequestHandler = async (
  req,
  res,
  next,
): Promise<void> => {
  try {
    const { id } = idParamsSchema.parse(req.params);
    const organizer_id = req.user?.id;
    if (!organizer_id) throw new AppError(401, "Unauthorized");
    const result = await eventService.updateEventByIdIntoDB(
      id,
      organizer_id,
      req.body,
    );
    sendResponse.success(res, "Event updated successfully", result);
  } catch (error) {
    next(error);
  }
};
const deleteEventById: RequestHandler = async (
  req,
  res,
  next,
): Promise<void> => {
  try {
    const { id } = idParamsSchema.parse(req.params);
    const organizer_id = req.user?.id;
    if (!organizer_id) throw new AppError(401, "Unauthorized");
    await eventService.deleteEventIntoDB(id, organizer_id);
    sendResponse.success(res, "Event deleted successfully", null);
  } catch (error) {
    next(error);
  }
};

export const eventController = {
  createEvent,
  getAllEvent,
  getEventById,
  updateEventById,
  deleteEventById,
};
