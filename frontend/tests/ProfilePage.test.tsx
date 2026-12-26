import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { getStoredUser, logout } from '../src/api/client'
import ProfilePage from '../src/pages/ProfilePage'

jest.mock('../src/api/client', () => ({
  getStoredUser: jest.fn(),
  logout: jest.fn(),
}))

const getStoredUserMock = getStoredUser as jest.Mock

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/profile']}>
      <Routes>
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/login" element={<p>Login screen</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('ProfilePage', () => {
  it('shows the user details', () => {
    getStoredUserMock.mockReturnValue({ id: 1, name: 'Test User', email: 'test@example.com' })
    renderPage()

    expect(screen.getByText('Test User')).toBeInTheDocument()
    expect(screen.getByText('test@example.com')).toBeInTheDocument()
  })

  it('shows a message when there are no stored details', () => {
    getStoredUserMock.mockReturnValue(null)
    renderPage()

    expect(screen.getByText(/Could not load your details/)).toBeInTheDocument()
  })

  it('logs out and goes to the login page', async () => {
    getStoredUserMock.mockReturnValue(null)
    renderPage()

    await userEvent.setup().click(screen.getByRole('button', { name: 'Log out' }))

    expect(logout).toHaveBeenCalled()
    expect(screen.getByText('Login screen')).toBeInTheDocument()
  })
}) 