import type { AuthResult, Note, NoteInput, User } from '../types'

const TOKEN_KEY = 'notes_app_token'
const USER_KEY = 'notes_app_user'

export class ApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function getStoredUser(): User | null {
  const raw = localStorage.getItem(USER_KEY)
  if (!raw) {
    return null
  }
  try {
    return JSON.parse(raw) as User
  } catch {
    return null
  }
}

function saveSession(result: AuthResult): void {
  localStorage.setItem(TOKEN_KEY, result.token)
  localStorage.setItem(USER_KEY, JSON.stringify(result.user))
}

export function clearSession(): void {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}

interface RequestOptions {
  method?: string
  body?: unknown
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = {}
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }
  const token = getToken()
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  let response: Response
  try {
    response = await fetch(`/api${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    })
  } catch {
    throw new ApiError('Cannot reach the server. Please try again.', 0)
  }

  const data: unknown = await response.json().catch(() => null)

  if (!response.ok) {
    if (response.status === 401 && token) {
      clearSession()
    }
    const message =
      typeof data === 'object' && data !== null && 'message' in data && typeof data.message === 'string'
        ? data.message
        : 'Something went wrong'
    throw new ApiError(message, response.status)
  }

  return data as T
}

export async function signup(name: string, email: string, password: string): Promise<User> {
  const data = await request<{ user: User }>('/auth/signup', {
    method: 'POST',
    body: { name, email, password },
  })
  return data.user
}

export async function login(email: string, password: string): Promise<User> {
  const result = await request<AuthResult>('/auth/login', {
    method: 'POST',
    body: { email, password },
  })
  saveSession(result)
  return result.user
}

export function logout(): void {
  clearSession()
}

export async function listNotes(): Promise<Note[]> {
  const data = await request<{ notes: Note[] }>('/notes')
  return data.notes
}

export async function getNote(id: number): Promise<Note> {
  const data = await request<{ note: Note }>(`/notes/${id}`)
  return data.note
}

export async function createNote(input: NoteInput): Promise<Note> {
  const data = await request<{ note: Note }>('/notes', { method: 'POST', body: input })
  return data.note
}

export async function updateNote(id: number, input: NoteInput): Promise<Note> {
  const data = await request<{ note: Note }>(`/notes/${id}`, { method: 'PUT', body: input })
  return data.note
}

export async function deleteNote(id: number): Promise<void> {
  await request<{ message: string }>(`/notes/${id}`, { method: 'DELETE' })
} 