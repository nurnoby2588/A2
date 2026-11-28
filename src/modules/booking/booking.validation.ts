import z from "zod";

export const bookingSchema = z.object({
  event_id: z
    .number()
    .int()
    .min(1, "Event id is required")
    .max(2147483647, "Event id too large"),
  tickets_booked: z
    .number()
    .int()
    .min(1, "Must be one or more")
    .max(2147483647, "Ticket booked is too large"),
});

export type IBookingPayload = z.infer<typeof bookingSchema>;
