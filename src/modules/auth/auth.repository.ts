import { pool } from "../../config/db";
import type { IUser, IUserResponse, UserRole } from "./auth.interface";

const findByEmail = async (email: string): Promise<IUser | null> => {
  const result = await pool.query(`SELECT * FROM users WHERE email=$1`, [
    email,
  ]);
  return result.rows[0] ?? null;
};
const findById = async (id: number): Promise<IUser | null> => {
  const result = await pool.query(`SELECT * FROM users WHERE id=$1`, [id]);
  return result.rows[0] ?? null;
};

const create = async (
  name: string,
  email: string,
  hashedPassword: string,
  role: UserRole,
): Promise<IUserResponse> => {
  const result = await pool.query(
    `
    INSERT INTO users(name, email, password,role) VALUES($1,$2,$3,$4) RETURNING id, name, email, role, created_at, updated_at
    `,
    [name, email, hashedPassword, role],
  );
  return result.rows[0];
};

export const authRepository = {
  findByEmail,
  create,
  findById
};
