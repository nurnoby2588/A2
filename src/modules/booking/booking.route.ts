import { Router } from "express";
import validate from "../../middleware/zod.validateRequest";
import auth from "../../middleware/auth.middleware";
import { bookingSchema } from "./booking.validation";
import { USER_ROLE } from "../auth/auth.interface";
import { bookingController } from "./booking.controller";

const router = Router();
router.post(
  "/",
  auth(USER_ROLE.attendee, USER_ROLE.organizer),
  validate({ body: bookingSchema }),
  bookingController.createBooking,
);
router.get("/", auth(), bookingController.getAllBooking);
router.patch("/:id/cancel", auth(), bookingController.cancelBooking);
export const bookingRouter = router;
