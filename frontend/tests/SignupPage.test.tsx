import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { ApiError, signup } from '../src/api/client'
import SignupPage from '../src/pages/SignupPage'

jest.mock('../src/api/client', () => ({
  ...jest.requireActual('../src/api/client'),
  signup: jest.fn(),
}))

const signupMock = signup as jest.Mock

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/signup']}>
      <Routes>
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/login" element={<p>Login screen</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

async function fillAndSubmit(password: string) {
  const user = userEvent.setup()
  await user.type(screen.getByLabelText('Name'), '  Ali  ')
  await user.type(screen.getByLabelText('Email'), 'ali@example.com')
  await user.type(screen.getByLabelText('Password'), password)
  await user.click(screen.getByRole('button', { name: 'Sign up' }))
}

describe('SignupPage', () => {
  beforeEach(() => {
    signupMock.mockReset()
  })

  it('creates the account with a trimmed name and goes to login', async () => {
    signupMock.mockResolvedValueOnce({ id: 1, name: 'Ali', email: 'ali@example.com' })
    renderPage()

    await fillAndSubmit('Test12345')

    expect(await screen.findByText('Login screen')).toBeInTheDocument()
    expect(signupMock).toHaveBeenCalledWith('Ali', 'ali@example.com', 'Test12345')
  })

  it('rejects a short password without calling the backend', async () => {
    renderPage()

    await fillAndSubmit('short')

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Password must be between 8 and 72 characters',
    )
    expect(signupMock).not.toHaveBeenCalled()
  })

  it('shows the error when the email is already registered', async () => {
    signupMock.mockRejectedValueOnce(new ApiError('Email is already registered', 409))
    renderPage()

    await fillAndSubmit('Test12345')

    expect(await screen.findByRole('alert')).toHaveTextContent('Email is already registered')
    expect(screen.queryByText('Login screen')).not.toBeInTheDocument()
  })
}) 