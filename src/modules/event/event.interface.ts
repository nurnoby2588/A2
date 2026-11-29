export interface IEvent {
  id: number;
  title: string;
  description: string;
  category: string;
  date: Date;
  location: string;
  total_seats: number;
  available_seats: number;
  price: string;
  organizer_id: number;
  created_at: Date;
  updated_at: Date;
}

export type TSingleEventResponse = IEvent & {
  organizer: {
    id: number;
    name: string;
    email: string;
  };
};

export interface IEventRow extends IEvent {
  user_id: number;
  user_name: string;
  user_email: string;
}
