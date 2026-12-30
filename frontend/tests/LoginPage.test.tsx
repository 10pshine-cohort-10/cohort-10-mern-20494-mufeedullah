import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { ApiError, login } from '../src/api/client'
import LoginPage from '../src/pages/LoginPage'

jest.mock('../src/api/client', () => ({
  ...jest.requireActual('../src/api/client'),
  login: jest.fn(),
}))

const loginMock = login as jest.Mock

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/login']}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/dashboard" element={<p>Dashboard screen</p>} />
        <Route path="/signup" element={<p>Signup screen</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

async function fillAndSubmit() {
  const user = userEvent.setup()
  await user.type(screen.getByLabelText('Email'), 'ali@example.com')
  await user.type(screen.getByLabelText('Password'), 'Test12345')
  await user.click(screen.getByRole('button', { name: 'Log in' }))
}

describe('LoginPage', () => {
  beforeEach(() => {
    loginMock.mockReset()
  })

  it('logs in and goes to the dashboard', async () => {
    loginMock.mockResolvedValueOnce({ id: 3, name: 'Ali', email: 'ali@example.com' })
    renderPage()

    await fillAndSubmit()

    expect(await screen.findByText('Dashboard screen')).toBeInTheDocument()
    expect(loginMock).toHaveBeenCalledWith('ali@example.com', 'Test12345')
  })

  it('shows the error message sent by the backend', async () => {
    loginMock.mockRejectedValueOnce(new ApiError('Invalid email or password', 401))
    renderPage()

    await fillAndSubmit()

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password')
    expect(screen.queryByText('Dashboard screen')).not.toBeInTheDocument()
  })

  it('shows a generic message for unexpected errors', async () => {
    loginMock.mockRejectedValueOnce(new Error('boom'))
    renderPage()

    await fillAndSubmit()

    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong')
  })

  it('has a link to the signup page', () => {
    renderPage()

    expect(screen.getByRole('link', { name: 'Create an account' })).toHaveAttribute('href', '/signup')
  })
}) 