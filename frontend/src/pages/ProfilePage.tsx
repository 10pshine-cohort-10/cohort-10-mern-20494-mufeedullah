import { Link, useNavigate } from 'react-router-dom'
import { getStoredUser, logout } from '../api/client'

export default function ProfilePage() {
  const navigate = useNavigate()
  const user = getStoredUser()

  function handleLogout() {
    logout()
    void navigate('/login')
  }

  return (
    <main className="profile-page">
      <h1>My profile</h1>

      {user ? (
        <dl className="profile-details">
          <dt>Name</dt>
          <dd>{user.name}</dd>
          <dt>Email</dt>
          <dd>{user.email}</dd>
        </dl>
      ) : (
        <p>Could not load your details. Please log in again.</p>
      )}

      <div className="profile-actions">
        <Link to="/dashboard">Back to notes</Link>
        <button type="button" onClick={handleLogout}>
          Log out
        </button>
      </div>
    </main>
    ) 
}    