export interface User {
  id: number
  name: string
  email: string
}

export interface AuthResult {
  token: string
  user: User
}

export interface Note {
  id: number
  user_id: number
  title: string
  content: string | null
  created_at: string
  updated_at: string
}

export interface NoteInput {
  title: string
  content: string
} 