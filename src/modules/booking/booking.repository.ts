import { pool } from "../../config/db";
import { AppError } from "../../utils/AppError";
import type { IEvent } from "../event/event.interface";
import type {
  IBooking,
  IBookingResponse,
  IBookingRow,
} from "./booking.interface";

const findEventById = async (id: number): Promise<IEvent | null> => {
  const result = await pool.query(
    `
    SELECT * FROM events WHERE id=$1
    `,
    [id],
  );
  return result.rows[0] ?? null;
};

const recordBooking = async (
  event_id: number,
  tickets_booked: number,
  user_id: number,
  total_price: number,
): Promise<IBooking | null> => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const seatUpdate = await client.query(
      `
    UPDATE events 
    SET available_seats=available_seats- $1, updated_at= NOW()
    WHERE id=$2 AND available_seats >=$1
    `,
      [tickets_booked, event_id],
    );
    if (seatUpdate.rowCount === 0) {
      await client.query("ROLLBACK");
      return null;
    }

    const result = await client.query(
      `
    INSERT INTO bookings (event_id,attendee_id,tickets_booked,total_price,status) VALUES($1,$2,$3,$4,$5) RETURNING *`,
      [event_id, user_id, tickets_booked, total_price, "confirmed"],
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

const find = async (attendee_id: number): Promise<IBookingResponse[]> => {
  const result = await pool.query<IBookingRow>(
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
    [attendee_id],
  );
  return result.rows.map(
    (row: IBookingRow): IBookingResponse => ({
      id: row.id,
      event: {
        id: row.event_id,
        title: row.event_title,
        date: row.event_date,
        location: row.event_location,
      },
      tickets_booked: row.tickets_booked,
      total_price: row.total_price,
      status: row.status,
      created_at: row.created_at,
    }),
  );
};

const findById = async (id: number): Promise<IBooking | null> => {
  const result = await pool.query(
    `SELECT * FROM bookings  
    WHERE id=$1`,
    [id],
  );
  return result.rows[0] ?? null;
};

const updateBooking = async (id: number): Promise<IBooking | null> => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const updateStatus = await client.query<IBooking>(
      `
    UPDATE bookings
    SET status='cancelled', updated_at=Now()
    WHERE id=$1 AND status='confirmed' RETURNING *
    `,
      [id],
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
      [tickets_booked, booking.event_id],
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

export const bookingRepository = {
  findById,
  findEventById,
  recordBooking,
  find,
  updateBooking,
};
