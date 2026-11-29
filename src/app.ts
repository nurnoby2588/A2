import express, { type Request, type Response } from "express";
import cors from "cors";
import { authRouter } from "./modules/auth/auth.route";
import globalError from "./middleware/error.middleware";
import { eventRouter } from "./modules/event/event.route";
import { bookingRouter } from "./modules/booking/booking.route";
import { AppError } from "./utils/AppError";
const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

var corsOptions = {
  origin: ["localhost:3000", "http://example.com"],
  optionsSuccessStatus: 200,
};

app.use(cors(corsOptions));

// route
app.use("/api/v1/auth", authRouter);
app.use("/api/v1/events", eventRouter);
app.use("/api/v1/bookings", bookingRouter);
app.get("/", (req: Request, res: Response): void => {
  res
    .status(200)
    .send({ success: true, message: "Server is running successfully" });
});
app.use((req: Request, res: Response): void => {
  throw new AppError(404, "Route not found");
});

app.use(globalError);
export default app;
