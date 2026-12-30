import { expect } from 'chai';
import jwt from 'jsonwebtoken';
import sinon from 'sinon';
import request from 'supertest';
import app from '../src/app';
import { pool } from '../src/config/db';
import { NoteRow } from '../src/repositories/noteRepository';

const USER_ID = 7;

function makeNote(overrides: Partial<NoteRow> = {}): NoteRow {
  return {
    id: 1,
    user_id: USER_ID,
    title: 'Shopping',
    content: '<p>Milk</p>',
    created_at: new Date('2026-01-01T10:00:00Z'),
    updated_at: new Date('2026-01-01T10:00:00Z'),
    ...overrides,
  } as unknown as NoteRow;
}

function authHeader(): string {
  return `Bearer ${jwt.sign({ userId: USER_ID }, 'test-secret')}`;
}

describe('notes routes', () => {
  let executeStub: sinon.SinonStub;

  beforeEach(() => {
    executeStub = sinon.stub(pool, 'execute') as unknown as sinon.SinonStub;
  });

  afterEach(() => {
    sinon.restore();
  });

  describe('authentication', () => {
    it('returns 401 when there is no token', async () => {
      const res = await request(app).get('/notes');

      expect(res.status).to.equal(401);
      expect(res.body.message).to.equal('Authentication required');
      expect(executeStub.called).to.equal(false);
    });

    it('returns 401 for an invalid token', async () => {
      const res = await request(app).get('/notes').set('Authorization', 'Bearer fake123');

      expect(res.status).to.equal(401);
      expect(res.body.message).to.equal('Invalid or expired token');
    });
  });

  describe('GET /notes', () => {
    it('lists only the notes of the logged-in user', async () => {
      executeStub.resolves([[makeNote({ id: 1 }), makeNote({ id: 2 })], []]);

      const res = await request(app).get('/notes').set('Authorization', authHeader());

      expect(res.status).to.equal(200);
      expect(res.body.notes).to.have.length(2);
      expect(executeStub.firstCall.args[1]).to.deep.equal([USER_ID]);
    });
  });

  describe('GET /notes/:id', () => {
    it('returns the note when it belongs to the user', async () => {
      executeStub.resolves([[makeNote({ id: 5 })], []]);

      const res = await request(app).get('/notes/5').set('Authorization', authHeader());

      expect(res.status).to.equal(200);
      expect(res.body.note.id).to.equal(5);
    });

    it('returns 404 when the note belongs to someone else', async () => {
      executeStub.resolves([[], []]);

      const res = await request(app).get('/notes/5').set('Authorization', authHeader());

      expect(res.status).to.equal(404);
      expect(res.body.message).to.equal('Note not found');
      expect(executeStub.firstCall.args[1]).to.deep.equal([5, USER_ID]);
    });

    it('returns 400 for an invalid id', async () => {
      const res = await request(app).get('/notes/abc').set('Authorization', authHeader());

      expect(res.status).to.equal(400);
      expect(res.body.message).to.equal('Invalid note id');
      expect(executeStub.called).to.equal(false);
    });
  });

  describe('POST /notes', () => {
    it('creates a note and trims the title', async () => {
      executeStub.onFirstCall().resolves([{ insertId: 9 }, []]);
      executeStub.onSecondCall().resolves([[makeNote({ id: 9, title: 'Ideas' })], []]);

      const res = await request(app)
        .post('/notes')
        .set('Authorization', authHeader())
        .send({ title: '  Ideas  ', content: '<p>New</p>' });

      expect(res.status).to.equal(201);
      expect(res.body.note.id).to.equal(9);
      expect(executeStub.firstCall.args[1]).to.deep.equal([USER_ID, 'Ideas', '<p>New</p>']);
    });

    it('stores empty content when content is not sent', async () => {
      executeStub.onFirstCall().resolves([{ insertId: 10 }, []]);
      executeStub.onSecondCall().resolves([[makeNote({ id: 10, content: '' })], []]);

      const res = await request(app)
        .post('/notes')
        .set('Authorization', authHeader())
        .send({ title: 'Only title' });

      expect(res.status).to.equal(201);
      expect(executeStub.firstCall.args[1]).to.deep.equal([USER_ID, 'Only title', '']);
    });

    it('returns 400 when the title is missing', async () => {
      const res = await request(app)
        .post('/notes')
        .set('Authorization', authHeader())
        .send({ content: 'no title' });

      expect(res.status).to.equal(400);
      expect(res.body.message).to.equal('Title is required');
      expect(executeStub.called).to.equal(false);
    });

    it('returns 400 when the title is longer than 255 characters', async () => {
      const res = await request(app)
        .post('/notes')
        .set('Authorization', authHeader())
        .send({ title: 'a'.repeat(256) });

      expect(res.status).to.equal(400);
      expect(res.body.message).to.equal('Title must be at most 255 characters');
    });

    it('returns 400 when the content is not a string', async () => {
      const res = await request(app)
        .post('/notes')
        .set('Authorization', authHeader())
        .send({ title: 'Ok', content: 123 });

      expect(res.status).to.equal(400);
      expect(res.body.message).to.equal('Content must be a string');
    });
  });

  describe('PUT /notes/:id', () => {
    it('updates an owned note', async () => {
      executeStub.onCall(0).resolves([[makeNote({ id: 3, title: 'Old' })], []]);
      executeStub.onCall(1).resolves([{ affectedRows: 1 }, []]);
      executeStub.onCall(2).resolves([[makeNote({ id: 3, title: 'New' })], []]);

      const res = await request(app)
        .put('/notes/3')
        .set('Authorization', authHeader())
        .send({ title: 'New', content: '<p>x</p>' });

      expect(res.status).to.equal(200);
      expect(res.body.note.title).to.equal('New');
      expect(executeStub.secondCall.args[1]).to.deep.equal(['New', '<p>x</p>', 3, USER_ID]);
    });

    it('returns 404 when updating a note that is not owned', async () => {
      executeStub.resolves([[], []]);

      const res = await request(app)
        .put('/notes/3')
        .set('Authorization', authHeader())
        .send({ title: 'New' });

      expect(res.status).to.equal(404);
      expect(executeStub.callCount).to.equal(1);
    });
  });

  describe('DELETE /notes/:id', () => {
    it('deletes an owned note', async () => {
      executeStub.onCall(0).resolves([[makeNote({ id: 4 })], []]);
      executeStub.onCall(1).resolves([{ affectedRows: 1 }, []]);

      const res = await request(app).delete('/notes/4').set('Authorization', authHeader());

      expect(res.status).to.equal(200);
      expect(res.body).to.deep.equal({ message: 'Note deleted' });
      expect(executeStub.secondCall.args[1]).to.deep.equal([4, USER_ID]);
    });

    it('returns 404 when deleting a note that is not owned', async () => {
      executeStub.resolves([[], []]);

      const res = await request(app).delete('/notes/4').set('Authorization', authHeader());

      expect(res.status).to.equal(404);
      expect(executeStub.callCount).to.equal(1);
    });
  });
}); 