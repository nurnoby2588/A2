import { Router } from "express";
import validate from "../../middleware/zod.validateRequest";

import { eventController } from "./event.controller";
import { eventSchema, updateEventSchema } from "./event.validation";
import auth from "../../middleware/auth.middleware";
import { USER_ROLE } from "../auth/auth.interface";

const router = Router();
router.post(
  "/",
  auth("organizer"),
  validate({ body: eventSchema }),
  eventController.createEvent,
);
router.get("/", eventController.getAllEvent);
router.get("/:id", eventController.getEventById);
router.patch(
  "/:id",
  auth(USER_ROLE.organizer),
  validate({ body: updateEventSchema }),
  eventController.updateEventById,
);
router.delete(
  "/:id",
  auth(USER_ROLE.organizer),
  eventController.deleteEventById,
);
export const eventRouter = router;
