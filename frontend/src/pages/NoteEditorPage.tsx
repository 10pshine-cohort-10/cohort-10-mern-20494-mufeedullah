import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { EditorContent, useEditor, useEditorState } from '@tiptap/react'
import type { Editor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { ApiError, createNote, getNote, updateNote } from '../api/client'

function Toolbar({ editor }: { editor: Editor }) {
  const state = useEditorState({
    editor,
    selector: (ctx) => ({
      bold: ctx.editor.isActive('bold'),
      italic: ctx.editor.isActive('italic'),
      heading: ctx.editor.isActive('heading', { level: 2 }),
      bulletList: ctx.editor.isActive('bulletList'),
      orderedList: ctx.editor.isActive('orderedList'),
      blockquote: ctx.editor.isActive('blockquote'),
    }),
  })

  function button(label: string, active: boolean, onClick: () => void) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-pressed={active}
        style={{ fontWeight: active ? 'bold' : 'normal' }}
      >
        {label}
      </button>
    )
  }

  return (
    <div className="editor-toolbar">
      {button('Bold', state.bold, () => editor.chain().focus().toggleBold().run())}
      {button('Italic', state.italic, () => editor.chain().focus().toggleItalic().run())}
      {button('Heading', state.heading, () =>
        editor.chain().focus().toggleHeading({ level: 2 }).run(),
      )}
      {button('Bullets', state.bulletList, () => editor.chain().focus().toggleBulletList().run())}
      {button('Numbers', state.orderedList, () => editor.chain().focus().toggleOrderedList().run())}
      {button('Quote', state.blockquote, () => editor.chain().focus().toggleBlockquote().run())}
    </div>
  )
}

export default function NoteEditorPage() {
  const navigate = useNavigate()
  const { id } = useParams()
  const noteId = id ? Number(id) : null

  const [title, setTitle] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(noteId !== null)
  const [saving, setSaving] = useState(false)

  const editor = useEditor({
    extensions: [StarterKit],
    content: '',
  })

  useEffect(() => {
    if (noteId === null || !editor) {
      return
    }
    getNote(noteId)
      .then((note) => {
        setTitle(note.title)
        editor.commands.setContent(note.content ?? '')
      })
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) {
          navigate('/login')
          return
        }
        setError(err instanceof ApiError ? err.message : 'Could not load the note')
      })
      .finally(() => setLoading(false))
  }, [noteId, editor, navigate])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!editor) {
      return
    }
    setError('')

    if (title.trim() === '') {
      setError('Title is required')
      return
    }

    setSaving(true)
    try {
      const input = { title: title.trim(), content: editor.getHTML() }
      if (noteId === null) {
        await createNote(input)
      } else {
        await updateNote(noteId, input)
      }
      navigate('/dashboard')
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        navigate('/login')
        return
      }
      setError(err instanceof ApiError ? err.message : 'Could not save the note')
    } finally {
      setSaving(false)
    }
  }

  return (
    <main className="editor-page">
      <h1>{noteId === null ? 'New note' : 'Edit note'}</h1>

      {error && <p className="form-error" role="alert">{error}</p>}
      {loading && <p>Loading note...</p>}

      <form onSubmit={handleSubmit}>
        <label htmlFor="title">Title</label>
        <input
          id="title"
          type="text"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={255}
          disabled={loading}
        />

        <label>Content</label>
        {editor && <Toolbar editor={editor} />}
        <EditorContent editor={editor} className="editor-content" />

        <div className="editor-actions">
          <button type="submit" disabled={saving || loading}>
            {saving ? 'Saving...' : 'Save'}
          </button>
          <button type="button" onClick={() => navigate('/dashboard')}>
            Cancel
          </button>
        </div>
      </form>
    </main>
  )
} 