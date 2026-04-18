export interface Profile {
  id: string
  email: string
  full_name: string | null
  created_at: string
}

export interface Mess {
  id: string
  name: string
  type: 'Hostel' | 'Cafeteria' | 'Institution' | 'Other'
  capacity: number
  created_by: string
  created_at: string
}

export interface MessMember {
  id: string
  mess_id: string
  user_id: string
  role: 'admin' | 'member'
  joined_at: string
}

export interface FoodEntry {
  id: string
  mess_id: string
  date: string
  people_served: number
  created_by: string
  created_at: string
  updated_at: string
  food_items?: FoodItem[]
}

export interface FoodItem {
  id: string
  entry_id: string
  name: string
  cooked_kg: number
  wasted_kg: number
}

export interface EntryWithItems extends FoodEntry {
  food_items: FoodItem[]
}

export interface ItemInput {
  name: string
  cooked_kg: string
  wasted_kg: string
}

export interface InsightRule {
  level: 'high' | 'medium' | 'low'
  icon: string
  title: string
  body: string
  action: string
}
