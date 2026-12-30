import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { getStoredUser, listNotes } from '../src/api/client'
import DashboardPage from '../src/pages/DashboardPage'

jest.mock('../src/api/client', () => ({
  ...jest.requireActual('../src/api/client'),
  listNotes: jest.fn(),
  getStoredUser: jest.fn(),
}))

const base = {
  user_id: 3,
  created_at: '2026-01-01T10:00:00.000Z',
  updated_at: '2026-01-01T10:00:00.000Z',
}

const notes = [
  { ...base, id: 1, title: 'Shopping', content: '<p>Buy <strong>milk</strong></p>' },
  { ...base, id: 2, title: 'Work', content: '<p>Send report</p>' },
]

async function renderAndSearch(text: string) {
  jest.mocked(listNotes).mockResolvedValueOnce(notes)
  jest.mocked(getStoredUser).mockReturnValue(null)
  render(
    <MemoryRouter>
      <DashboardPage />
    </MemoryRouter>,
  )
  await userEvent.setup().type(await screen.findByLabelText('Search notes'), text)
}

describe('DashboardPage search', () => {
  it('filters by title, ignoring case', async () => {
    await renderAndSearch('WORK')

    expect(screen.getByText('Work')).toBeInTheDocument()
    expect(screen.queryByText('Shopping')).not.toBeInTheDocument()
  })

  it('filters by note content', async () => {
    await renderAndSearch('milk')

    expect(screen.getByText('Shopping')).toBeInTheDocument()
    expect(screen.queryByText('Work')).not.toBeInTheDocument()
  })

  it('shows a message when nothing matches', async () => {
    await renderAndSearch('zzz')

    expect(screen.getByText('No notes match your search.')).toBeInTheDocument()
  })
}) 