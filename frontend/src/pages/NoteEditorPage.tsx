 import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { EditorContent, useEditor, useEditorState } from '@tiptap/react'
import type { Editor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { ApiError, createNote, getNote, updateNote } from '../api/client'

type LoadState = 'loading' | 'ready' | 'failed'

function Toolbar({ editor, disabled }: { editor: Editor; disabled: boolean }) {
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
        disabled={disabled}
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

function NoteEditor({ noteId }: { noteId: number | null }) {
  const navigate = useNavigate()

  const [title, setTitle] = useState('')
  const [error, setError] = useState('')
  const [loadState, setLoadState] = useState<LoadState>(noteId === null ? 'ready' : 'loading')
  const [reloadKey, setReloadKey] = useState(0)
  const [saving, setSaving] = useState(false)

  const editor = useEditor({
    extensions: [StarterKit],
    content: '',
    editable: noteId === null,
    editorProps: {
      attributes: { 'aria-labelledby': 'note-content-label' },
    },
  })

  useEffect(() => {
    if (noteId === null || !editor) {
      return
    }

    let ignore = false
    editor.setEditable(false)

    getNote(noteId)
      .then((note) => {
        if (ignore) {
          return
        }
        setTitle(note.title)
        editor.commands.setContent(note.content ?? '')
        editor.setEditable(true)
        setLoadState('ready')
      })
      .catch((err) => {
        if (ignore) {
          return
        }
        if (err instanceof ApiError && err.status === 401) {
          void navigate('/login')
          return
        }
        setError(err instanceof ApiError ? err.message : 'Could not load the note')
        setLoadState('failed')
      })

    return () => {
      ignore = true
    }
  }, [noteId, editor, navigate, reloadKey])

  function handleRetry() {
    setError('')
    setLoadState('loading')
    setReloadKey((current) => current + 1)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!editor || loadState !== 'ready') {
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
      void navigate('/dashboard')
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        void navigate('/login')
        return
      }
      setError(err instanceof ApiError ? err.message : 'Could not save the note')
    } finally {
      setSaving(false)
    }
  }

  const ready = loadState === 'ready'

  return (
    <main className="editor-page">
      <h1>{noteId === null ? 'New note' : 'Edit note'}</h1>

      {error && <p className="form-error" role="alert">{error}</p>}
      {loadState === 'loading' && <p>Loading note...</p>}

      <form onSubmit={handleSubmit}>
        <label htmlFor="title">Title</label>
        <input
          id="title"
          type="text"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={255}
          disabled={!ready}
        />

        <span id="note-content-label" className="field-label">Content</span>
        {editor && <Toolbar editor={editor} disabled={!ready} />}
        <EditorContent editor={editor} className="editor-content" />

        <div className="editor-actions">
          <button type="submit" disabled={saving || !ready}>
            {saving ? 'Saving...' : 'Save'}
          </button>
          {loadState === 'failed' && (
            <button type="button" onClick={handleRetry}>
              Retry
            </button>
          )}
          <button type="button" onClick={() => void navigate('/dashboard')}>
            Cancel
          </button>
        </div>
      </form>
    </main>
  )
}

export default function NoteEditorPage() {
  const { id } = useParams()
  const noteId = id ? Number(id) : null

  // The key makes React create a fresh editor and state for every note.
  return <NoteEditor key={id ?? 'new'} noteId={noteId} />
} 