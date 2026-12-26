import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ApiError, deleteNote, getStoredUser, listNotes } from '../api/client'
import NotesTransfer from '../components/NotesTransfer'
import type { Note } from '../types'

const PREVIEW_LENGTH = 120

function toText(html: string | null): string {
  if (!html) {
    return ''
  }
  const doc = new DOMParser().parseFromString(html, 'text/html')
  return doc.body.textContent?.trim() ?? ''
}

function toPreview(html: string | null): string {
  const text = toText(html)
  return text.length > PREVIEW_LENGTH ? `${text.slice(0, PREVIEW_LENGTH)}...` : text
}

export default function DashboardPage() {
  const navigate = useNavigate()
  const user = getStoredUser()
  const [notes, setNotes] = useState<Note[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [deletingIds, setDeletingIds] = useState<number[]>([])
  const [query, setQuery] = useState('')

  const search = query.trim().toLowerCase()
  const visibleNotes = notes.filter(
    (note) =>
      note.title.toLowerCase().includes(search) ||
      toText(note.content).toLowerCase().includes(search),
  )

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

     {!loading && (
        <NotesTransfer notes={notes} onImported={(note) => setNotes((current) => [note, ...current])} />
      )}
      
      {notes.length > 0 && (
        
        <input
          type="search"
          className="note-search"
          aria-label="Search notes"
          placeholder="Search notes..."
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      )}
      {notes.length > 0 && visibleNotes.length === 0 && <p>No notes match your search.</p>}

      <ul className="note-list">
        {visibleNotes.map((note) => (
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