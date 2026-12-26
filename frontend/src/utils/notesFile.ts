export interface NoteData {
  title: string
  content: string
}

const MAX_NOTES = 100
const MAX_TITLE_LENGTH = 255

export function toExportJson(notes: { title: string; content: string | null }[]): string {
  const data = notes.map((note) => ({ title: note.title, content: note.content ?? '' }))
  return JSON.stringify(data, null, 2)
}

function toNote(item: unknown): NoteData {
  const { title, content } = (item ?? {}) as { title?: unknown; content?: unknown }
  if (typeof title !== 'string' || !title.trim() || title.trim().length > MAX_TITLE_LENGTH) {
    throw new Error('Each note needs a title of 1 to 255 characters')
  }
  if (content !== undefined && typeof content !== 'string') {
    throw new Error('Note content must be text')
  }
  return { title: title.trim(), content: content ?? '' }
}

export function parseNotesJson(text: string): NoteData[] {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error('The file is not valid JSON')
  }
  if (!Array.isArray(data) || data.length === 0 || data.length > MAX_NOTES) {
    throw new Error('The file must contain 1 to 100 notes')
  }
  return data.map(toNote)
}