import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { ApiError, deleteNote, getStoredUser, listNotes } from '../src/api/client'
import DashboardPage from '../src/pages/DashboardPage'

jest.mock('../src/api/client', () => ({
  ...jest.requireActual('../src/api/client'),
  listNotes: jest.fn(),
  deleteNote: jest.fn(),
  getStoredUser: jest.fn(),
}))

const listNotesMock = listNotes as jest.Mock
const deleteNoteMock = deleteNote as jest.Mock
const getStoredUserMock = getStoredUser as jest.Mock

const note = {
  id: 5,
  user_id: 3,
  title: 'Shopping',
  content: '<p>Buy <strong>milk</strong></p>',
  created_at: '2026-01-01T10:00:00.000Z',
  updated_at: '2026-01-01T10:00:00.000Z',
}

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/dashboard']}>
      <Routes>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/login" element={<p>Login screen</p>} />
        <Route path="/notes/new" element={<p>New note screen</p>} />
        <Route path="/notes/:id" element={<p>Edit note screen</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('DashboardPage', () => {
  beforeEach(() => {
    listNotesMock.mockReset()
    deleteNoteMock.mockReset()
    getStoredUserMock.mockReturnValue({ id: 3, name: 'Test User', email: 'test@example.com' })
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  it('shows a message when there are no notes', async () => {
    listNotesMock.mockResolvedValueOnce([])
    renderPage()

    expect(await screen.findByText(/No notes yet/)).toBeInTheDocument()
  })

  it('lists notes with a plain text preview', async () => {
    listNotesMock.mockResolvedValueOnce([note])
    renderPage()

    expect(await screen.findByText('Shopping')).toBeInTheDocument()
    expect(screen.getByText('Buy milk')).toBeInTheDocument()
    expect(screen.queryByText(/<p>/)).not.toBeInTheDocument()
  })

  it('shows the name of the logged in user as a profile link', async () => {
    listNotesMock.mockResolvedValueOnce([])
    renderPage()

    expect(await screen.findByRole('link', { name: 'Test User' })).toHaveAttribute('href', '/profile')
  })

  it('deletes a note after the user confirms', async () => {
    listNotesMock.mockResolvedValueOnce([note])
    deleteNoteMock.mockResolvedValueOnce(undefined)
    jest.spyOn(window, 'confirm').mockReturnValue(true)
    renderPage()

    await userEvent.setup().click(await screen.findByRole('button', { name: 'Delete' }))

    await waitFor(() => expect(screen.queryByText('Shopping')).not.toBeInTheDocument())
    expect(deleteNoteMock).toHaveBeenCalledWith(5)
  })

  it('keeps the note when the user cancels the confirmation', async () => {
    listNotesMock.mockResolvedValueOnce([note])
    jest.spyOn(window, 'confirm').mockReturnValue(false)
    renderPage()

    await userEvent.setup().click(await screen.findByRole('button', { name: 'Delete' }))

    expect(deleteNoteMock).not.toHaveBeenCalled()
    expect(screen.getByText('Shopping')).toBeInTheDocument()
  })

  it('goes to the login page when the token is rejected', async () => {
    listNotesMock.mockRejectedValueOnce(new ApiError('Invalid or expired token', 401))
    renderPage()

    expect(await screen.findByText('Login screen')).toBeInTheDocument()
  })

  it('shows an error message when loading fails', async () => {
    listNotesMock.mockRejectedValueOnce(new ApiError('Internal server error', 500))
    renderPage()

    expect(await screen.findByRole('alert')).toHaveTextContent('Internal server error')
  })

  it('opens the editor from the New note and Edit buttons', async () => {
    listNotesMock.mockResolvedValue([note])
    const user = userEvent.setup()

    renderPage()
    await user.click(await screen.findByRole('button', { name: 'Edit' }))
    expect(await screen.findByText('Edit note screen')).toBeInTheDocument()
  })

  it('opens an empty editor from the New note button', async () => {
    listNotesMock.mockResolvedValueOnce([])
    renderPage()

    await userEvent.setup().click(await screen.findByRole('button', { name: 'New note' }))

    expect(await screen.findByText('New note screen')).toBeInTheDocument()
  })
}) 