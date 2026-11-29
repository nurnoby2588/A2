import { pool } from "../../config/db";
import {
  type IEvent,
  type IEventRow,
  type TSingleEventResponse,
} from "./event.interface";

const create = async (
  title: string,
  description: string,
  category: string,
  date: string,
  location: string,
  total_seats: number,
  available_seats: number,
  price: number,
  organizer_id: number,
): Promise<IEvent> => {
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
      organizer_id,
    ],
  );
  return result.rows[0];
};

const find = async (search?: string): Promise<IEvent[]> => {
  let result;
  if (search) {
    result = await pool.query(
      `SELECT * FROM events WHERE title ILIKE $1 OR description ILIKE $1 
      ORDER BY created_at DESC`,
      [`%${search}%`],
    );
  } else {
    result = await pool.query(`SELECT * FROM events ORDER BY created_at DESC`);
  }
  return result.rows;
};

const findById = async (id: number): Promise<TSingleEventResponse | null> => {
  const result = await pool.query<IEventRow>(
    `SELECT 
    events.*,
    users.id AS user_id,
    users.name AS user_name,
    users.email AS user_email
      FROM events  
      INNER JOIN users ON organizer_id=users.id
    WHERE events.id=$1`,
    [id],
  );
  const row = result.rows[0];
  if (!row) return null;
  const { user_email, user_id, user_name, ...event } = row;
  return {
    ...event,
    organizer: { id: user_id, name: user_name, email: user_email },
  };
};

const countTicketBook = async (eventId: number): Promise<number> => {
  const booking = await pool.query(
    `SELECT tickets_booked FROM bookings WHERE event_id=$1 AND status='confirmed'`,
    [eventId],
  );

  const count = booking.rows.reduce(
    (sum: number, curr: { tickets_booked: number }): number =>
      sum + curr.tickets_booked,
    0,
  );
  return count;
};

const updateOne = async (
  id: number,
  organizer_id: number,
  category?: string,
  date?: string,
  description?: string,
  location?: string,
  price?: number,
  title?: string,
  total_seats?: number,
  available_seats?: number,
): Promise<IEvent | undefined> => {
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
      organizer_id,
    ],
  );
  return result.rows[0];
};

const hasConfirmBookingById = async (id: number): Promise<boolean> => {
  const result = await pool.query(
    `
    SELECT * FROM bookings WHERE event_id=$1 AND status='confirmed'`,
    [id],
  );
  return (result.rowCount ?? 0) > 0;
};

const deleteOne = async (id: number): Promise<boolean> => {
  const result = await pool.query(
    `
    DELETE FROM events WHERE id=$1`,
    [id],
  );
  return (result.rowCount ?? 0) > 0;
};

export const eventRepository = {
  create,
  find,
  findById,
  countTicketBook,
  updateOne,
  hasConfirmBookingById,
  deleteOne,
};
