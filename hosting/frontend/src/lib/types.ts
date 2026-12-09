export type Role = 'admin' | 'staff'
export type User = { id: number; name: string; email: string; role: Role }

export const ROLES: { value: Role; label: string; help: string }[] = [
  { value: 'staff', label: 'Staf', help: 'Kelola model, klien, booking, dan kalender.' },
  { value: 'admin', label: 'Admin', help: 'Semua akses staf, ditambah mengelola akun staf dan role.' },
]

export type BookingStatus = 'option' | 'confirmed' | 'completed' | 'cancelled'

export type Model = {
  id: number
  name: string
  gender: string | null
  birth_date: string | null
  category: string | null
  status: 'active' | 'inactive'
  height_cm: number | null
  bust_cm: number | null
  waist_cm: number | null
  hips_cm: number | null
  shoe_size: string | null
  hair_color: string | null
  eye_color: string | null
  phone: string | null
  email: string | null
  instagram: string | null
  bio: string | null
  slug: string | null
  is_public: number
  notes: string | null
}

/** What a model sees and edits about themselves in the portal. */
export type PortalModel = Omit<Model, 'category' | 'status' | 'notes'>
export type PortalData = {
  account: { email: string } | null
  csrf: string
  agency: string
  model?: PortalModel
  draft?: ProfileDraft | null
  photos?: Photo[]
}

export type ModelCard = Pick<Model, 'id' | 'name' | 'category' | 'status' | 'height_cm' | 'birth_date' | 'instagram' | 'is_public'> & {
  cover_id: number | null
}

export type Approval = 'approved' | 'pending' | 'rejected'
export type Photo = { id: number; is_cover: number; approval: Approval; review_note: string | null }

/** Public profile fields a model can change; changes wait for agency approval. */
export const PUBLIC_FIELD_LABELS: Record<string, string> = {
  name: 'Nama',
  bio: 'Bio',
  instagram: 'Instagram',
  height_cm: 'Tinggi (cm)',
  bust_cm: 'Dada (cm)',
  waist_cm: 'Pinggang (cm)',
  hips_cm: 'Pinggul (cm)',
  shoe_size: 'Sepatu',
  hair_color: 'Warna rambut',
  eye_color: 'Warna mata',
}

/** A model's proposed public changes (only the fields that differ from the approved profile). */
export type ProfileDraft = {
  data: Record<string, string | number | null>
  status: 'pending' | 'rejected'
  review_note: string | null
  submitted_at: string
}

export type PendingApproval = { id: number; name: string; submitted_at: string | null; pending_photos: number; cover_id: number | null }

export type Client = {
  id: number
  name: string
  company: string | null
  email: string | null
  phone: string | null
  notes: string | null
}

export type Booking = {
  id: number
  model_id: number
  client_id: number
  title: string
  location: string | null
  start_at: string // "YYYY-MM-DDTHH:mm"
  end_at: string
  rate: number
  status: BookingStatus
  notes: string | null
  model_name: string
  client_name: string
  client_company: string | null
}

export const BOOKING_STATUSES: { value: BookingStatus; label: string }[] = [
  { value: 'option', label: 'Option' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'completed', label: 'Selesai' },
  { value: 'cancelled', label: 'Batal' },
]

export const MODEL_CATEGORIES = ['Fashion', 'Runway', 'Commercial', 'Fitness', 'Kids', 'Plus Size', 'Talent']
