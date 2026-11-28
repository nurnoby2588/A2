import { Pool } from "pg";
import config from "./env";
import { AppError } from "../utils/AppError";

export const pool = new Pool({
  connectionString: config.database_url,
});

export const initDB = async () => {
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
  } catch (error: any) {
    console.error(error);
    throw new AppError(
      400,
      `${error.message}` || "Failed to create table",
      error,
    );
  }
};


