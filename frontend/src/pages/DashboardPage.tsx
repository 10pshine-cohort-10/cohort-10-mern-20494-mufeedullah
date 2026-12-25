import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ApiError, deleteNote, getStoredUser, listNotes } from '../api/client'
import type { Note } from '../types'

const PREVIEW_LENGTH = 120

function toPreview(html: string | null): string {
  if (!html) {
    return ''
  }
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const text = doc.body.textContent?.trim() ?? ''
  return text.length > PREVIEW_LENGTH ? `${text.slice(0, PREVIEW_LENGTH)}...` : text
}

export default function DashboardPage() {
  const navigate = useNavigate()
  const user = getStoredUser()
  const [notes, setNotes] = useState<Note[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [deletingIds, setDeletingIds] = useState<number[]>([])

  useEffect(() => {
    let ignore = false

    listNotes()
      .then((data) => {
        if (!ignore) {
          setNotes(data)
        }
      })
      .catch((err) => {
        if (ignore) {
          return
        }
        if (err instanceof ApiError && err.status === 401) {
          void navigate('/login')
          return
        }
        setError(err instanceof ApiError ? err.message : 'Something went wrong')
      })
      .finally(() => {
        if (!ignore) {
          setLoading(false)
        }
      })

    return () => {
      ignore = true
    }
  }, [navigate])

  async function handleDelete(note: Note) {
    if (deletingIds.includes(note.id)) {
      return
    }
    if (!window.confirm(`Delete "${note.title}"?`)) {
      return
    }

    setError('')
    setDeletingIds((current) => [...current, note.id])
    try {
      await deleteNote(note.id)
      setNotes((current) => current.filter((item) => item.id !== note.id))
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        void navigate('/login')
        return
      }
      setError(err instanceof ApiError ? err.message : 'Could not delete the note')
    } finally {
      setDeletingIds((current) => current.filter((id) => id !== note.id))
    }
  }

  return (
    <main className="dashboard">
      <header className="dashboard-header">
        <h1>My notes</h1>
        <div className="dashboard-actions">
          <Link to="/profile">{user?.name ?? 'Profile'}</Link>
          <button type="button" onClick={() => void navigate('/notes/new')}>
            New note
          </button>
        </div>
      </header>

      {error && <p className="form-error" role="alert">{error}</p>}
      {loading && <p>Loading notes...</p>}
      {!loading && !error && notes.length === 0 && (
        <p>No notes yet. Click "New note" to create your first one.</p>
      )}

      <ul className="note-list">
        {notes.map((note) => (
          <li key={note.id} className="note-card">
            <h2>{note.title}</h2>
            <p>{toPreview(note.content)}</p>
            <small>Updated {new Date(note.updated_at).toLocaleString()}</small>
            <div className="note-card-actions">
              <button type="button" onClick={() => void navigate(`/notes/${note.id}`)}>
                Edit
              </button>
              <button
                type="button"
                onClick={() => handleDelete(note)}
                disabled={deletingIds.includes(note.id)}
              >
                {deletingIds.includes(note.id) ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </li>
        ))}
      </ul>
    </main>
  )
}  