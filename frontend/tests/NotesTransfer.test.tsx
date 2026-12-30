import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createNote } from '../src/api/client'
import NotesTransfer from '../src/components/NotesTransfer'
import { parseNotesJson, toExportJson } from '../src/utils/notesFile'

jest.mock('../src/api/client', () => ({ createNote: jest.fn() }))

const note = {
  id: 1,
  user_id: 3,
  title: 'Shopping',
  content: '<p>Milk</p>',
  created_at: '2026-01-01T10:00:00.000Z',
  updated_at: '2026-01-01T10:00:00.000Z',
}

function jsonFile(text: string) {
  return new File([text], 'notes.json', { type: 'application/json' })
}

describe('notes file', () => {
  it('exports only title and content', () => {
    expect(JSON.parse(toExportJson([note]))).toEqual([{ title: 'Shopping', content: '<p>Milk</p>' }])
  })

  it.each(['oops', '{}', '[]', '[{"title":""}]', '[{"title":"A","content":5}]'])(
    'rejects bad input %s',
    (text) => {
      expect(() => parseNotesJson(text)).toThrow()
    },
  )
})

describe('NotesTransfer', () => {
  it('downloads the notes', async () => {
    URL.createObjectURL = jest.fn(() => 'blob:notes')
    URL.revokeObjectURL = jest.fn()
    const click = jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    render(<NotesTransfer notes={[note]} onImported={jest.fn()} />)

    await userEvent.setup().click(screen.getByRole('button', { name: 'Export notes' }))

    expect(click).toHaveBeenCalled()
  })

  it('creates a note for each imported entry', async () => {
    jest.mocked(createNote).mockResolvedValue(note)
    const onImported = jest.fn()
    render(<NotesTransfer notes={[]} onImported={onImported} />)

    await userEvent.setup().upload(screen.getByLabelText('Import notes'), jsonFile(toExportJson([note])))

    expect(await screen.findByRole('status')).toHaveTextContent('Imported 1 notes')
    expect(onImported).toHaveBeenCalledWith(note)
  })

  it('shows an error for a bad file', async () => {
    render(<NotesTransfer notes={[]} onImported={jest.fn()} />)

    await userEvent.setup().upload(screen.getByLabelText('Import notes'), jsonFile('oops'))

    expect(await screen.findByRole('status')).toHaveTextContent('not valid JSON')
  })
})