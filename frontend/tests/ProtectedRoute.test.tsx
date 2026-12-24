import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import ProtectedRoute from '../src/components/ProtectedRoute'

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/login" element={<p>Login screen</p>} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <p>Secret page</p>
            </ProtectedRoute>
          }
        /> 
      </Routes>
    </MemoryRouter>,
  )
}

describe('ProtectedRoute', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('redirects to /login when there is no token', () => {
    renderAt('/dashboard')

    expect(screen.getByText('Login screen')).toBeInTheDocument()
    expect(screen.queryByText('Secret page')).not.toBeInTheDocument()
  })

  it('shows the page when a token exists', () => {
    localStorage.setItem('notes_app_token', 'abc')

    renderAt('/dashboard')

    expect(screen.getByText('Secret page')).toBeInTheDocument()
  })
}) 