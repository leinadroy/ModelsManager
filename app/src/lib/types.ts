export type User = { id: number; name: string; email: string };

export type Model = {
  id: number;
  name: string;
  gender: string | null;
  birth_date: string | null;
  category: string | null;
  status: "active" | "inactive";
  height_cm: number | null;
  bust_cm: number | null;
  waist_cm: number | null;
  hips_cm: number | null;
  shoe_size: string | null;
  hair_color: string | null;
  eye_color: string | null;
  phone: string | null;
  email: string | null;
  instagram: string | null;
  notes: string | null;
  created_at: string;
};

export type Photo = { id: number; model_id: number; file_name: string; is_cover: number };

export type Client = {
  id: number;
  name: string;
  company: string | null;
  email: string | null;
  phone: string | null;
  notes: string | null;
  created_at: string;
};

export type BookingStatus = "option" | "confirmed" | "completed" | "cancelled";

export type Booking = {
  id: number;
  model_id: number;
  client_id: number;
  title: string;
  location: string | null;
  start_at: string;
  end_at: string;
  rate: number;
  status: BookingStatus;
  notes: string | null;
};

export type BookingRow = Booking & { model_name: string; client_name: string; client_company: string | null };

export type FormState = { error?: string } | undefined;

export const BOOKING_STATUSES: { value: BookingStatus; label: string }[] = [
  { value: "option", label: "Option" },
  { value: "confirmed", label: "Confirmed" },
  { value: "completed", label: "Selesai" },
  { value: "cancelled", label: "Batal" },
];

export const MODEL_CATEGORIES = ["Fashion", "Runway", "Commercial", "Fitness", "Kids", "Plus Size", "Talent"];
