import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { ApiError, createNote, getNote, updateNote } from '../src/api/client'
import NoteEditorPage from '../src/pages/NoteEditorPage'

jest.mock('../src/api/client', () => ({
  ...jest.requireActual('../src/api/client'),
  getNote: jest.fn(),
  createNote: jest.fn(),
  updateNote: jest.fn(),
}))

const getNoteMock = getNote as jest.Mock
const createNoteMock = createNote as jest.Mock
const updateNoteMock = updateNote as jest.Mock

const note = { id: 5, title: 'Shopping', content: '<p>Buy milk</p>' }

function renderPage(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/notes/new" element={<NoteEditorPage />} />
        <Route path="/notes/:id" element={<NoteEditorPage />} />
        <Route path="/dashboard" element={<p>Dashboard screen</p>} />
        <Route path="/login" element={<p>Login screen</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('NoteEditorPage', () => {
  beforeEach(() => {
    getNoteMock.mockReset()
    createNoteMock.mockReset()
    updateNoteMock.mockReset()
  })

  it('requires a title before saving', async () => {
    renderPage('/notes/new')

    await userEvent.setup().click(screen.getByRole('button', { name: 'Save' }))

    expect(screen.getByRole('alert')).toHaveTextContent('Title is required')
    expect(createNoteMock).not.toHaveBeenCalled()
  })

  it('creates a note and returns to the dashboard', async () => {
    createNoteMock.mockResolvedValueOnce(note)
    const user = userEvent.setup()
    renderPage('/notes/new')

    await user.type(screen.getByLabelText('Title'), '  Ideas  ')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(await screen.findByText('Dashboard screen')).toBeInTheDocument()
    expect(createNoteMock).toHaveBeenCalledWith({ title: 'Ideas', content: '<p></p>' })
  })

  it('loads an existing note and saves the changes', async () => {
    getNoteMock.mockResolvedValueOnce(note)
    updateNoteMock.mockResolvedValueOnce(note)
    renderPage('/notes/5')

    expect(await screen.findByDisplayValue('Shopping')).toBeInTheDocument()
    expect(screen.getByText('Buy milk')).toBeInTheDocument()
    await userEvent.setup().click(screen.getByRole('button', { name: 'Save' }))

    expect(await screen.findByText('Dashboard screen')).toBeInTheDocument()
    expect(updateNoteMock).toHaveBeenCalledWith(5, { title: 'Shopping', content: '<p>Buy milk</p>' })
  })

  it('lets the user retry when loading fails', async () => {
    getNoteMock.mockRejectedValueOnce(new ApiError('Note not found', 404))
    getNoteMock.mockResolvedValueOnce(note)
    renderPage('/notes/5')

    expect(await screen.findByRole('alert')).toHaveTextContent('Note not found')
    await userEvent.setup().click(screen.getByRole('button', { name: 'Retry' }))

    expect(await screen.findByDisplayValue('Shopping')).toBeInTheDocument()
  })

  it('goes to login when the session has expired', async () => {
    getNoteMock.mockRejectedValueOnce(new ApiError('Invalid or expired token', 401))
    renderPage('/notes/5')

    expect(await screen.findByText('Login screen')).toBeInTheDocument()
  })

  it('shows an error when saving fails', async () => {
    createNoteMock.mockRejectedValueOnce(new ApiError('Internal server error', 500))
    const user = userEvent.setup()
    renderPage('/notes/new')

    await user.type(screen.getByLabelText('Title'), 'Ideas')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Internal server error')
  })

  it('toggles toolbar formatting', async () => {
    renderPage('/notes/new')
    const user = userEvent.setup()

    for (const name of ['Bold', 'Italic', 'Heading', 'Bullets', 'Numbers', 'Quote']) {
      const button = screen.getByRole('button', { name })
      await user.click(button)
      await waitFor(() => expect(button).toHaveAttribute('aria-pressed', 'true'))
      await user.click(button)
    }
  })

  it('returns to the dashboard on cancel', async () => {
    renderPage('/notes/new')

    await userEvent.setup().click(screen.getByRole('button', { name: 'Cancel' }))

    expect(screen.getByText('Dashboard screen')).toBeInTheDocument()
  })
}) 