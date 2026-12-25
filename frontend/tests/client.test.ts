import {
  ApiError,
  createNote,
  deleteNote,
  getStoredUser,
  getToken,
  listNotes,
  login,
  logout,
  signup,
  updateNote,
} from '../src/api/client'

const fetchMock = jest.fn()
const user = { id: 3, name: 'Test User', email: 'test@example.com' }

function respond(status: number, body: unknown) {
  fetchMock.mockResolvedValueOnce({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  })
}

beforeEach(() => {
  localStorage.clear()
  fetchMock.mockReset()
  globalThis.fetch = fetchMock as unknown as typeof fetch
})

describe('api client', () => {
  it('login saves the token and user in localStorage', async () => {
    respond(200, { token: 'abc', user })

    const result = await login('test@example.com', 'Test12345')

    expect(result).toEqual(user)
    expect(getToken()).toBe('abc')
    expect(getStoredUser()).toEqual(user)

    const [url, options] = fetchMock.mock.calls[0]
    expect(url).toBe('/api/auth/login')
    expect(options.method).toBe('POST')
    expect(JSON.parse(options.body)).toEqual({ email: 'test@example.com', password: 'Test12345' })
  })

  it('signup returns the user but does not save a session', async () => {
    respond(201, { user })

    const result = await signup('Test User', 'test@example.com', 'Test12345')

    expect(result).toEqual(user)
    expect(getToken()).toBeNull()
  })

  it('sends the Authorization header when a token exists', async () => {
    localStorage.setItem('notes_app_token', 'abc')
    respond(200, { notes: [] })

    await listNotes()

    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe('Bearer abc')
  })

  it('does not send an Authorization header without a token', async () => {
    respond(200, { notes: [] })

    await listNotes()

    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBeUndefined()
  })

  it('throws an ApiError with the message sent by the backend', async () => {
    respond(409, { message: 'Email is already registered' })

    const promise = signup('Ali', 'ali@example.com', 'Test12345')

    await expect(promise).rejects.toBeInstanceOf(ApiError)
    await expect(promise).rejects.toMatchObject({
      message: 'Email is already registered',
      status: 409,
    })
  })

  it('clears the saved session when the backend answers 401', async () => {
    localStorage.setItem('notes_app_token', 'old')
    localStorage.setItem('notes_app_user', JSON.stringify(user))
    respond(401, { message: 'Invalid or expired token' })

    await expect(listNotes()).rejects.toMatchObject({ status: 401 })

    expect(getToken()).toBeNull()
    expect(getStoredUser()).toBeNull()
  })

  it('throws a friendly error when the server cannot be reached', async () => {
    fetchMock.mockRejectedValueOnce(new Error('offline'))

    await expect(listNotes()).rejects.toMatchObject({
      message: 'Cannot reach the server. Please try again.',
      status: 0,
    })
  })

  it('uses a default message when the error body is not JSON', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 500,
      json: async () => {
        throw new Error('not json')
      },
    })

    await expect(listNotes()).rejects.toMatchObject({ message: 'Something went wrong', status: 500 })
  })

  it('logout removes the token and user', () => {
    localStorage.setItem('notes_app_token', 'abc')
    localStorage.setItem('notes_app_user', JSON.stringify(user))

    logout()

    expect(getToken()).toBeNull()
    expect(getStoredUser()).toBeNull()
  })

  it('getStoredUser returns null when the saved value is corrupted', () => {
    localStorage.setItem('notes_app_user', '{bad')

    expect(getStoredUser()).toBeNull()
  })

  it('createNote posts the note to /api/notes', async () => {
    respond(201, { note: { id: 9 } })

    const note = await createNote({ title: 'Ideas', content: '<p>x</p>' })

    expect(note.id).toBe(9)
    const [url, options] = fetchMock.mock.calls[0]
    expect(url).toBe('/api/notes')
    expect(options.method).toBe('POST')
    expect(JSON.parse(options.body)).toEqual({ title: 'Ideas', content: '<p>x</p>' })
  })

  it('updateNote sends PUT to the note url', async () => {
    respond(200, { note: { id: 5 } })

    await updateNote(5, { title: 'New', content: '' })

    const [url, options] = fetchMock.mock.calls[0]
    expect(url).toBe('/api/notes/5')
    expect(options.method).toBe('PUT')
  })

  it('deleteNote sends DELETE to the note url', async () => {
    respond(200, { message: 'Note deleted' })

    await deleteNote(4)

    const [url, options] = fetchMock.mock.calls[0]
    expect(url).toBe('/api/notes/4')
    expect(options.method).toBe('DELETE')
  })
}) 