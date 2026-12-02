
      import { createRequire } from 'module';
      const require = createRequire(import.meta.url);
    

// src/app.ts
import express from "express";
import cors from "cors";

// src/modules/auth/auth.route.ts
import { Router } from "express";

// src/middleware/zod.validateRequest.ts
var validate = (schemas) => {
  return async (req, res, next) => {
    try {
      if (schemas.body) {
        req.body = await schemas.body.parseAsync(req.body);
      }
      if (schemas.params) {
        req.params = await schemas.params.parseAsync(
          req.params
        );
      }
      if (schemas.query) {
        req.query = await schemas.query.parseAsync(
          req.query
        );
      }
      next();
    } catch (error) {
      next(error);
    }
  };
};
var zod_validateRequest_default = validate;

// src/modules/auth/auth.validation.ts
import z from "zod";

// src/modules/auth/auth.interface.ts
var USER_ROLE = {
  attendee: "attendee",
  organizer: "organizer"
};

// src/modules/auth/auth.validation.ts
var userSchema = z.object({
  name: z.string().trim().min(1, "Name is required.").max(150, "Name cannot exceed 150 characters."),
  email: z.string().trim().toLowerCase().email("Please provide a valid email address.").max(150, "Email cannot exceed 150 characters."),
  password: z.string().min(6, "Password must be at least 6 characters long.").max(128, "Password cannot exceed 128 characters."),
  role: z.enum(USER_ROLE).default(USER_ROLE.attendee)
});
var loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Please provide a valid email address.").max(150, "Email cannot exceed 150 characters."),
  password: z.string().min(1, "Password is required.")
});

// src/utils/sendResponse.ts
var sendResponse = {
  success: (res, message, data) => {
    return res.status(200).json({
      success: true,
      message,
      data
    });
  },
  created: (res, message, data) => {
    return res.status(201).json({
      success: true,
      message,
      data
    });
  },
  error: (res, statusCode, message, errors) => {
    return res.status(statusCode).json({
      success: false,
      message,
      ...errors && { errors }
    });
  }
};
var sendResponse_default = sendResponse;

// src/utils/AppError.ts
var AppError = class extends Error {
  constructor(statusCode, message, errors) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
    this.name = "AppError";
    Object.setPrototypeOf(this, new.target.prototype);
    Error.captureStackTrace(this, this.constructor);
  }
  statusCode;
  errors;
};

// src/utils/passwordHelper.ts
import bcrypt from "bcryptjs";
var hashPassword = async (password) => {
  return await bcrypt.hash(password, 10);
};
var comparePassword = async (plainPassword, hashPassword2) => {
  return await bcrypt.compare(plainPassword, hashPassword2);
};
var passwordHelper = {
  hashPassword,
  comparePassword
};

// src/config/env.ts
import dotenv from "dotenv";
import path from "path";
import z2 from "zod";
dotenv.config({ path: path.join(process.cwd(), ".env") });
var envSchema = z2.object({
  PORT: z2.string().default("4000"),
  DATABASE_URL: z2.string(),
  JWT_SECRET: z2.string().min(1),
  JWT_EXPIRES_IN: z2.string().default("7d")
});
var env = envSchema.parse(process.env);
var config = {
  port: env.PORT,
  database_url: env.DATABASE_URL,
  jwt_secret: env.JWT_SECRET,
  jwt_expires_in: env.JWT_EXPIRES_IN
};
var env_default = config;

// src/utils/tokenHelper.ts
import jwt from "jsonwebtoken";
var generateToken = (payload) => {
  return jwt.sign(payload, env_default.jwt_secret, {
    expiresIn: env_default.jwt_expires_in
  });
};
var verifyToken = (token) => {
  try {
    const decode = jwt.verify(token, env_default.jwt_secret);
    if (typeof decode === "string" || !decode.id || !decode.role) {
      throw new AppError(401, "Unauthorized");
    }
    return { id: decode.id, role: decode.role };
  } catch (error) {
    throw new AppError(401, "Unauthorized");
  }
};
var jwtHelper = {
  generateToken,
  verifyToken
};

// src/config/db.ts
import { Pool } from "pg";
var pool = new Pool({
  connectionString: env_default.database_url
});
var initDB = async () => {
  try {
    const time = await pool.query(`SELECT NOW()`);
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users(
      id SERIAL PRIMARY KEY,
      name VARCHAR(150) NOT NULL,
      email VARCHAR(150) UNIQUE NOT NULL,
      password VARCHAR(255) NOT NULL,
      role VARCHAR(50) NOT NULL CHECK(role in('attendee','organizer')) DEFAULT 'attendee',
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
      )
      `);
    await pool.query(`
      CREATE TABLE IF NOT EXISTS events(
      id SERIAL PRIMARY KEY,
      title VARCHAR(255) NOT NULL,
      description TEXT NOT NULL,
      category VARCHAR(150) NOT NULL,
      date TIMESTAMPTZ  NOT NULL,
      location VARCHAR(255)  NOT NULL,
      total_seats INT NOT NULL CHECK(total_seats > 0),
      available_seats INT NOT NULL CHECK(available_seats >= 0 AND available_seats <= total_seats),
      price NUMERIC(10,2) NOT NULL CHECK(price >= 0),
      organizer_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
      )
      `);
    await pool.query(`
      CREATE TABLE IF NOT EXISTS bookings(
      id SERIAL PRIMARY KEY,
      event_id INT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
      attendee_id INT NOT NULL REFERENCES users(id)  ON DELETE CASCADE,
      tickets_booked INT NOT NULL CHECK(tickets_booked > 0),
      total_price NUMERIC(10,2) NOT NULL,
      status varchar(50) NOT NULL CHECK(status IN('confirmed','cancelled')) DEFAULT 'confirmed',

      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
      )
      `);
    console.log(`Database connected on time`, time.rows[0].now);
  } catch (error) {
    console.error("Failed to initialize database", error);
    throw error;
  }
};

// src/modules/auth/auth.repository.ts
var findByEmail = async (email) => {
  const result = await pool.query(`SELECT * FROM users WHERE email=$1`, [
    email
  ]);
  return result.rows[0] ?? null;
};
var findById = async (id) => {
  const result = await pool.query(`SELECT * FROM users WHERE id=$1`, [id]);
  return result.rows[0] ?? null;
};
var create = async (name, email, hashedPassword, role) => {
  const result = await pool.query(
    `
    INSERT INTO users(name, email, password,role) VALUES($1,$2,$3,$4) RETURNING id, name, email, role, created_at, updated_at
    `,
    [name, email, hashedPassword, role]
  );
  return result.rows[0];
};
var authRepository = {
  findByEmail,
  create,
  findById
};

// src/modules/auth/auth.service.ts
var createUserIntoDB = async (payload) => {
  const { name, email, password, role } = payload;
  const existingUser = await authRepository.findByEmail(email);
  if (existingUser) {
    throw new AppError(409, "email already registered");
  }
  const hashedPassword = await passwordHelper.hashPassword(password);
  return authRepository.create(name, email, hashedPassword, role);
};
var loginUserIntoDB = async (payload) => {
  const { email, password } = payload;
  const existingUser = await authRepository.findByEmail(email);
  if (!existingUser) {
    throw new AppError(401, "Invalid email or password");
  }
  const isMatch = await passwordHelper.comparePassword(
    password,
    existingUser.password
  );
  if (!isMatch) {
    throw new AppError(401, "Invalid email or password");
  }
  const jwtPayload = {
    id: existingUser.id,
    role: existingUser.role
  };
  const token = jwtHelper.generateToken(jwtPayload);
  return {
    token,
    user: {
      id: existingUser.id,
      name: existingUser.name,
      email: existingUser.email,
      role: existingUser.role
    }
  };
};
var authService = {
  createUserIntoDB,
  loginUserIntoDB
};

// src/modules/auth/auth.controller.ts
var createUser = async (req, res, next) => {
  try {
    const result = await authService.createUserIntoDB(req.body);
    sendResponse_default.created(res, "User registered successfully", result);
  } catch (error) {
    next(error);
  }
};
var login = async (req, res, next) => {
  try {
    const result = await authService.loginUserIntoDB(req.body);
    sendResponse_default.success(res, "Login successful", result);
  } catch (error) {
    next(error);
  }
};
var authController = {
  createUser,
  login
};

// src/modules/auth/auth.route.ts
var router = Router();
router.post(
  "/signup",
  zod_validateRequest_default({ body: userSchema }),
  authController.createUser
);
router.post("/login", zod_validateRequest_default({ body: loginSchema }), authController.login);
var authRouter = router;

// src/middleware/error.middleware.ts
import { ZodError } from "zod";
import { DatabaseError } from "pg";
var DB_ERRORS = {
  "23505": { status: 409, message: "email already registered" },
  "22003": { status: 400, message: "Numeric value is out of range" },
  "22021": { status: 400, message: "Input contains invalid characters" }
};
var globalError = (err, req, res, next) => {
  if (err instanceof AppError) {
    return sendResponse_default.error(res, err.statusCode, err.message, err.errors);
  }
  if (err instanceof ZodError) {
    const errors = err.issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message
    }));
    return sendResponse_default.error(res, 400, "Validation Error", errors);
  }
  if (err instanceof SyntaxError && "body" in err) {
    return sendResponse_default.error(res, 400, "Invalid JSON body");
  }
  if (err instanceof DatabaseError && err.code) {
    const known = DB_ERRORS[err.code];
    if (known) {
      return sendResponse_default.error(res, known.status, known.message);
    }
  }
  console.error(err);
  return sendResponse_default.error(res, 500, "Internal Server Error");
};
var error_middleware_default = globalError;

// src/modules/event/event.route.ts
import { Router as Router2 } from "express";

// src/modules/event/event.repository.ts
var create2 = async (title, description, category, date, location, total_seats, available_seats, price, organizer_id) => {
  const result = await pool.query(
    `
      INSERT INTO events(title, description, category, date, location, total_seats,available_seats, price,organizer_id) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *
      `,
    [
      title,
      description,
      category,
      date,
      location,
      total_seats,
      available_seats,
      price,
      organizer_id
    ]
  );
  return result.rows[0];
};
var find = async (search) => {
  let result;
  if (search) {
    result = await pool.query(
      `SELECT * FROM events WHERE title ILIKE $1 OR description ILIKE $1 
      ORDER BY created_at DESC`,
      [`%${search}%`]
    );
  } else {
    result = await pool.query(`SELECT * FROM events ORDER BY created_at DESC`);
  }
  return result.rows;
};
var findById2 = async (id) => {
  const result = await pool.query(
    `SELECT 
    events.*,
    users.id AS user_id,
    users.name AS user_name,
    users.email AS user_email
      FROM events  
      INNER JOIN users ON organizer_id=users.id
    WHERE events.id=$1`,
    [id]
  );
  const row = result.rows[0];
  if (!row) return null;
  const { user_email, user_id, user_name, ...event } = row;
  return {
    ...event,
    organizer: { id: user_id, name: user_name, email: user_email }
  };
};
var countTicketBook = async (eventId) => {
  const booking = await pool.query(
    `SELECT tickets_booked FROM bookings WHERE event_id=$1 AND status='confirmed'`,
    [eventId]
  );
  const count = booking.rows.reduce(
    (sum, curr) => sum + curr.tickets_booked,
    0
  );
  return count;
};
var updateOne = async (id, organizer_id, category, date, description, location, price, title, total_seats, available_seats) => {
  const result = await pool.query(
    `
    UPDATE events
    SET 
    title=COALESCE($1, title),
    description=COALESCE($2, description),
    category=COALESCE($3, category),
    date=COALESCE($4, date),
    location=COALESCE($5, location),
    total_seats=COALESCE($6, total_seats), 
    price=COALESCE($7, price),
    available_seats=COALESCE($8, available_seats),
    updated_at= NOW()

    WHERE id=$9 AND organizer_id=$10 RETURNING *

    `,
    [
      title,
      description,
      category,
      date,
      location,
      total_seats,
      price,
      available_seats,
      id,
      organizer_id
    ]
  );
  return result.rows[0];
};
var hasConfirmBookingById = async (id) => {
  const result = await pool.query(
    `
    SELECT * FROM bookings WHERE event_id=$1 AND status='confirmed'`,
    [id]
  );
  return (result.rowCount ?? 0) > 0;
};
var deleteOne = async (id) => {
  const result = await pool.query(
    `
    DELETE FROM events WHERE id=$1`,
    [id]
  );
  return (result.rowCount ?? 0) > 0;
};
var eventRepository = {
  create: create2,
  find,
  findById: findById2,
  countTicketBook,
  updateOne,
  hasConfirmBookingById,
  deleteOne
};

// src/modules/event/event.service.ts
var createEventIntoDB = async (payload, userId) => {
  const { title, description, category, date, location, total_seats, price } = payload;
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
    organizer_id
  );
  return result;
};
var getAllEventFromDB = async (search) => {
  const result = await eventRepository.find(search);
  return result;
};
var getEventByIdFromDB = async (id) => {
  const result = await eventRepository.findById(id);
  if (!result) throw new AppError(404, "event not found");
  return result;
};
var updateEventByIdIntoDB = async (id, organizer_id, payload) => {
  const { category, date, description, location, price, title, total_seats } = payload;
  const existing = await eventRepository.findById(id);
  if (!existing) throw new AppError(404, "event not found");
  if (existing.organizer_id !== organizer_id) {
    throw new AppError(403, "Your are not owner of event");
  }
  const sold = await eventRepository.countTicketBook(id);
  if (total_seats !== void 0 && total_seats < sold) {
    throw new AppError(
      400,
      "New total can't be small then ticket already sold"
    );
  }
  const available_seats = total_seats !== void 0 ? total_seats - sold : existing.available_seats;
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
    available_seats
  );
  if (!result) throw new AppError(404, "Event not found");
  return result;
};
var deleteEventIntoDB = async (id, userId) => {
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
var eventService = {
  createEventIntoDB,
  getAllEventFromDB,
  getEventByIdFromDB,
  updateEventByIdIntoDB,
  deleteEventIntoDB
};

// src/modules/event/event.validation.ts
import z3 from "zod";
var eventSchema = z3.object({
  title: z3.string().trim().min(1, "Title is required").max(255),
  description: z3.string().trim().min(1, "Description is required"),
  category: z3.string().trim().min(1, "Category is required").max(150),
  date: z3.iso.datetime(),
  location: z3.string().trim().min(1, "Location is required").max(255),
  total_seats: z3.number({ error: "Total seats must be a number" }).int("Total seats must be full number").min(1, "Total seats must be at least 1").max(2147483647, "Total seats is too large"),
  price: z3.number().min(0, "Price cannot be negative").max(9999999999e-2, "Price is too large").refine(
    (value) => Math.round(value * 100) / 100 === value,
    "Price can have at most 2 decimal places"
  )
});
var idParamsSchema = z3.object({
  id: z3.string().regex(/^\d+$/, "Invalid id params").transform(Number).pipe(z3.number().int().min(1).max(2147483647))
});
var updateEventSchema = eventSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  "at least one required"
);

// src/modules/event/event.controller.ts
var createEvent = async (req, res, next) => {
  try {
    const userId = req.user?.id;
    if (!userId) throw new AppError(401, "Unauthorized");
    const result = await eventService.createEventIntoDB(req.body, userId);
    sendResponse_default.created(res, "Event created successfully", result);
  } catch (error) {
    next(error);
  }
};
var getAllEvent = async (req, res, next) => {
  try {
    const rawSearch = req.query.search;
    const search = typeof rawSearch === "string" ? rawSearch : void 0;
    const result = await eventService.getAllEventFromDB(search);
    sendResponse_default.success(res, "Events retrieved successfully", result);
  } catch (error) {
    next(error);
  }
};
var getEventById = async (req, res, next) => {
  try {
    const { id } = idParamsSchema.parse(req.params);
    const result = await eventService.getEventByIdFromDB(id);
    sendResponse_default.success(res, "Event retrieved successfully", result);
  } catch (error) {
    next(error);
  }
};
var updateEventById = async (req, res, next) => {
  try {
    const { id } = idParamsSchema.parse(req.params);
    const organizer_id = req.user?.id;
    if (!organizer_id) throw new AppError(401, "Unauthorized");
    const result = await eventService.updateEventByIdIntoDB(
      id,
      organizer_id,
      req.body
    );
    sendResponse_default.success(res, "Event updated successfully", result);
  } catch (error) {
    next(error);
  }
};
var deleteEventById = async (req, res, next) => {
  try {
    const { id } = idParamsSchema.parse(req.params);
    const organizer_id = req.user?.id;
    if (!organizer_id) throw new AppError(401, "Unauthorized");
    await eventService.deleteEventIntoDB(id, organizer_id);
    sendResponse_default.success(res, "Event deleted successfully", null);
  } catch (error) {
    next(error);
  }
};
var eventController = {
  createEvent,
  getAllEvent,
  getEventById,
  updateEventById,
  deleteEventById
};

// src/middleware/auth.middleware.ts
var auth = (...roles) => {
  return async (req, res, next) => {
    try {
      const data = req.headers.authorization;
      const token = data?.startsWith("Bearer") ? data.split(" ")[1] : data;
      if (!token) throw new AppError(401, "Unauthorized");
      const decoded = jwtHelper.verifyToken(token);
      const user = await authRepository.findById(decoded.id);
      if (!user) {
        throw new AppError(401, "Unauthorized");
      }
      if (roles.length > 0 && !roles.includes(user.role)) {
        throw new AppError(403, "Unauthorized");
      }
      req.user = { id: user.id, role: user.role };
      next();
    } catch (error) {
      next(error);
    }
  };
};
var auth_middleware_default = auth;

// src/modules/event/event.route.ts
var router2 = Router2();
router2.post(
  "/",
  auth_middleware_default("organizer"),
  zod_validateRequest_default({ body: eventSchema }),
  eventController.createEvent
);
router2.get("/", eventController.getAllEvent);
router2.get("/:id", eventController.getEventById);
router2.patch(
  "/:id",
  auth_middleware_default(USER_ROLE.organizer),
  zod_validateRequest_default({ body: updateEventSchema }),
  eventController.updateEventById
);
router2.delete(
  "/:id",
  auth_middleware_default(USER_ROLE.organizer),
  eventController.deleteEventById
);
var eventRouter = router2;

// src/modules/booking/booking.route.ts
import { Router as Router3 } from "express";

// src/modules/booking/booking.validation.ts
import z4 from "zod";
var bookingSchema = z4.object({
  event_id: z4.number().int().min(1, "Event id is required").max(2147483647, "Event id too large"),
  tickets_booked: z4.number().int().min(1, "Must be one or more").max(2147483647, "Ticket booked is too large")
});

// src/modules/booking/booking.repository.ts
var findEventById = async (id) => {
  const result = await pool.query(
    `
    SELECT * FROM events WHERE id=$1
    `,
    [id]
  );
  return result.rows[0] ?? null;
};
var recordBooking = async (event_id, tickets_booked, user_id, total_price) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const seatUpdate = await client.query(
      `
    UPDATE events 
    SET available_seats=available_seats- $1, updated_at= NOW()
    WHERE id=$2 AND available_seats >=$1
    `,
      [tickets_booked, event_id]
    );
    if (seatUpdate.rowCount === 0) {
      await client.query("ROLLBACK");
      return null;
    }
    const result = await client.query(
      `
    INSERT INTO bookings (event_id,attendee_id,tickets_booked,total_price,status) VALUES($1,$2,$3,$4,$5) RETURNING *`,
      [event_id, user_id, tickets_booked, total_price, "confirmed"]
    );
    await client.query("COMMIT");
    return result.rows[0] ?? null;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};
var find2 = async (attendee_id) => {
  const result = await pool.query(
    `
    SELECT 
     bookings.id,
     bookings.tickets_booked,
     bookings.total_price,
     bookings.status,
     bookings.created_at,
     events.id AS event_id,
     events.title AS event_title,
     events.date AS event_date,
     events.location AS event_location
     FROM bookings
     INNER JOIN events ON bookings.event_id=events.id
     WHERE bookings.attendee_id = $1
     ORDER BY bookings.created_at  DESC
     `,
    [attendee_id]
  );
  return result.rows.map(
    (row) => ({
      id: row.id,
      event: {
        id: row.event_id,
        title: row.event_title,
        date: row.event_date,
        location: row.event_location
      },
      tickets_booked: row.tickets_booked,
      total_price: row.total_price,
      status: row.status,
      created_at: row.created_at
    })
  );
};
var findById3 = async (id) => {
  const result = await pool.query(
    `SELECT * FROM bookings  
    WHERE id=$1`,
    [id]
  );
  return result.rows[0] ?? null;
};
var updateBooking = async (id) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const updateStatus = await client.query(
      `
    UPDATE bookings
    SET status='cancelled', updated_at=Now()
    WHERE id=$1 AND status='confirmed' RETURNING *
    `,
      [id]
    );
    const booking = updateStatus.rows[0];
    if (!booking) {
      await client.query("ROLLBACK");
      return null;
    }
    const tickets_booked = booking.tickets_booked;
    const addSeats = await client.query(
      `
      UPDATE events
      SET available_seats=available_seats + $1,  updated_at=Now()
      WHERE id=$2`,
      [tickets_booked, booking.event_id]
    );
    if (addSeats.rowCount === 0) {
      throw new AppError(500, "Failed to add available_seats");
    }
    await client.query("COMMIT");
    return booking;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};
var bookingRepository = {
  findById: findById3,
  findEventById,
  recordBooking,
  find: find2,
  updateBooking
};

// src/modules/booking/booking.service.ts
var createBookingIntoDB = async (payload, user_id) => {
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
    total_price
  );
  if (!booking) throw new AppError(400, "Insufficient seats for this event");
  return booking;
};
var getAllBookingFromDB = async (attendee_id) => {
  const result = await bookingRepository.find(attendee_id);
  return result;
};
var cancelBookingIntoDB = async (id, user_id) => {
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
var bookingService = {
  createBookingIntoDB,
  getAllBookingFromDB,
  cancelBookingIntoDB
};

// src/modules/booking/booking.controller.ts
var createBooking = async (req, res, next) => {
  try {
    const user_id = req.user?.id;
    if (!user_id) throw new AppError(401, "Unauthorized");
    const result = await bookingService.createBookingIntoDB(req.body, user_id);
    sendResponse_default.created(res, "Tickets booked successfully", result);
  } catch (error) {
    next(error);
  }
};
var getAllBooking = async (req, res, next) => {
  try {
    const attendee_id = req.user?.id;
    if (!attendee_id) throw new AppError(401, "Unauthorized");
    const result = await bookingService.getAllBookingFromDB(attendee_id);
    sendResponse_default.success(res, "Bookings retrieved successfully", result);
  } catch (error) {
    next(error);
  }
};
var cancelBooking = async (req, res, next) => {
  try {
    const { id } = idParamsSchema.parse(req.params);
    const user_id = req.user?.id;
    if (!user_id) throw new AppError(401, "Unauthorized");
    const result = await bookingService.cancelBookingIntoDB(id, user_id);
    sendResponse_default.success(res, "Booking cancelled successfully", result);
  } catch (error) {
    next(error);
  }
};
var bookingController = {
  createBooking,
  getAllBooking,
  cancelBooking
};

// src/modules/booking/booking.route.ts
var router3 = Router3();
router3.post(
  "/",
  auth_middleware_default(USER_ROLE.attendee, USER_ROLE.organizer),
  zod_validateRequest_default({ body: bookingSchema }),
  bookingController.createBooking
);
router3.get("/", auth_middleware_default(), bookingController.getAllBooking);
router3.patch("/:id/cancel", auth_middleware_default(), bookingController.cancelBooking);
var bookingRouter = router3;

// src/app.ts
var app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
var corsOptions = {
  origin: ["localhost:3000", "http://example.com"],
  optionsSuccessStatus: 200
};
app.use(cors(corsOptions));
app.use("/api/v1/auth", authRouter);
app.use("/api/v1/events", eventRouter);
app.use("/api/v1/bookings", bookingRouter);
app.get("/", (req, res) => {
  res.status(200).send({ success: true, message: "Server is running successfully" });
});
app.use((req, res) => {
  throw new AppError(404, "Route not found");
});
app.use(error_middleware_default);
var app_default = app;

// src/server.ts
var startServer = async () => {
  try {
    await initDB();
    app_default.listen(env_default.port, () => {
      console.log("Server running successfully in port", env_default.port);
    });
  } catch (error) {
  }
};
startServer();
//# sourceMappingURL=server.js.map