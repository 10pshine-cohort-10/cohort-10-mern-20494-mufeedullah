import { useState, type ChangeEvent } from 'react'
import { createNote } from '../api/client'
import type { Note } from '../types'
import { parseNotesJson, toExportJson } from '../utils/notesFile'

interface Props {
  notes: Note[]
  onImported: (note: Note) => void
}

function readFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('Could not read the file'))
    reader.readAsText(file)
  })
}

export default function NotesTransfer({ notes, onImported }: Readonly<Props>) {
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  function handleExport() {
    const blob = new Blob([toExportJson(notes)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'notes.json'
    link.click()
    URL.revokeObjectURL(url)
  }

  async function handleImport(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target
    const file = input.files?.[0]
    if (!file) {
      return
    }

    setBusy(true)
    setMessage('')
    let count = 0
    try {
      const items = parseNotesJson(await readFile(file))
      for (const item of items) {
        onImported(await createNote(item))
        count += 1
      }
      setMessage(`Imported ${count} notes`)
    } catch (error) {
      const reason = error instanceof Error ? error.message : 'Import failed'
      setMessage(`${reason} (imported ${count} notes)`)
    } finally {
      setBusy(false)
      input.value = ''
    }
  }

  return (
    <div className="notes-transfer">
      <button type="button" onClick={handleExport} disabled={notes.length === 0}>
        Export notes
      </button>
      <label>
        Import notes
        <input type="file" accept=".json,application/json" onChange={handleImport} disabled={busy} />
      </label>
      {message && <p role="status">{message}</p>}
    </div>
  )
}