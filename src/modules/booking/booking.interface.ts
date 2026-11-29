export const BOOKING_STATUS = {
  confirmed: "confirmed",
  cancelled: "cancelled",
} as const;

export type BookingStatus =
  (typeof BOOKING_STATUS)[keyof typeof BOOKING_STATUS];

export interface IBooking {
  id: number;
  event_id: number;
  attendee_id: number;
  tickets_booked: number;
  total_price: string;
  status: BookingStatus;

  created_at: Date;
  updated_at: Date;
}

export type IBookingResponse = Omit<
  IBooking,
  "event_id" | "attendee_id" | "updated_at"
> & {
  event: {
    id: number;
    title: string;
    date: Date;
    location: string;
  };
};

export interface IBookingRow extends Omit<
  IBooking,
  "event_id" | "attendee_id" | "updated_at"
> {
  event_id: number;
  event_title: string;
  event_date: Date;
  event_location: string;
}
