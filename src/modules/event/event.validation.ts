import z from "zod";

export const eventSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(255),
  description: z.string().trim().min(1, "Description is required"),
  category: z.string().trim().min(1, "Category is required").max(150),
  date: z.iso.datetime(),
  location: z.string().trim().min(1, "Location is required").max(255),
  total_seats: z
    .number({ error: "Total seats must be a number" })
    .int("Total seats must be full number")
    .min(1, "Total seats must be at least 1")
    .max(2147483647, "Total seats is too large"),
  price: z
    .number()
    .min(0, "Price cannot be negative")
    .max(99999999.99, "Price is too large")
    .refine(
      (value: number): boolean => Math.round(value * 100) / 100 === value,
      "Price can have at most 2 decimal places",
    ),
});

export const idParamsSchema = z.object({
  id: z
    .string()
    .regex(/^\d+$/, "Invalid id params")
    .transform(Number)
    .pipe(z.number().int().min(1).max(2147483647)),
});

export const updateEventSchema = eventSchema
  .partial()
  .refine(
    (data: object): boolean => Object.keys(data).length > 0,
    "at least one required",
  );

export type IEventPayload = z.infer<typeof eventSchema>;
export type TUpdateEventPayload = z.infer<typeof updateEventSchema>;
