import bcrypt from 'bcrypt';
import { expect } from 'chai';
import sinon from 'sinon';
import request from 'supertest';
import app from '../src/app';
import { pool } from '../src/config/db';
import { UserRow } from '../src/repositories/userRepository';

const PASSWORD = 'Test12345';

function makeUser(passwordHash: string): UserRow {
  return {
    id: 3,
    name: 'Test User',
    email: 'test@example.com',
    password_hash: passwordHash,
    created_at: new Date('2026-01-01T10:00:00Z'),
  } as unknown as UserRow;
}

describe('auth routes', () => {
  let executeStub: sinon.SinonStub;
  let passwordHash: string;

  before(async () => {
    passwordHash = await bcrypt.hash(PASSWORD, 4);
  });

  beforeEach(() => {
    executeStub = sinon.stub(pool, 'execute') as unknown as sinon.SinonStub;
  });

  afterEach(() => {
    sinon.restore();
  });

  describe('POST /auth/signup', () => {
    it('creates a user, trims the name and lowercases the email', async () => {
      executeStub.onFirstCall().resolves([[], []]);
      executeStub.onSecondCall().resolves([{ insertId: 12 }, []]);

      const res = await request(app)
        .post('/auth/signup')
        .send({ name: '  Ali  ', email: 'ALI@Example.com', password: PASSWORD });

      expect(res.status).to.equal(201);
      expect(res.body).to.deep.equal({
        user: { id: 12, name: 'Ali', email: 'ali@example.com' },
      });
      expect(executeStub.firstCall.args[1]).to.deep.equal(['ali@example.com']);
    });

    it('returns 400 when the name is missing', async () => {
      const res = await request(app)
        .post('/auth/signup')
        .send({ email: 'ali@example.com', password: PASSWORD });

      expect(res.status).to.equal(400);
      expect(res.body.message).to.equal('Name is required');
      expect(executeStub.called).to.equal(false);
    });

    it('returns 400 for an invalid email', async () => {
      const res = await request(app)
        .post('/auth/signup')
        .send({ name: 'Ali', email: 'not-an-email', password: PASSWORD });

      expect(res.status).to.equal(400);
      expect(res.body.message).to.equal('A valid email is required');
    });

    it('returns 400 when the password is too short', async () => {
      const res = await request(app)
        .post('/auth/signup')
        .send({ name: 'Ali', email: 'ali@example.com', password: 'short' });

      expect(res.status).to.equal(400);
      expect(res.body.message).to.equal('Password must be between 8 and 72 characters');
    });

    it('returns 409 when the email is already registered', async () => {
      executeStub.resolves([[makeUser(passwordHash)], []]);

      const res = await request(app)
        .post('/auth/signup')
        .send({ name: 'Ali', email: 'test@example.com', password: PASSWORD });

      expect(res.status).to.equal(409);
      expect(res.body.message).to.equal('Email is already registered');
    });

    it('returns 400 for a malformed JSON body', async () => {
      const res = await request(app)
        .post('/auth/signup')
        .set('Content-Type', 'application/json')
        .send('{bad');

      expect(res.status).to.equal(400);
      expect(res.body.message).to.equal('Invalid JSON in request body');
    });
  });

  describe('POST /auth/login', () => {
    it('returns a token and the user for correct credentials', async () => {
      executeStub.resolves([[makeUser(passwordHash)], []]);

      const res = await request(app)
        .post('/auth/login')
        .send({ email: 'test@example.com', password: PASSWORD });

      expect(res.status).to.equal(200);
      expect(res.body.token).to.be.a('string');
      expect(res.body.user).to.deep.equal({
        id: 3,
        name: 'Test User',
        email: 'test@example.com',
      });
    });

    it('returns 401 for a wrong password', async () => {
      executeStub.resolves([[makeUser(passwordHash)], []]);

      const res = await request(app)
        .post('/auth/login')
        .send({ email: 'test@example.com', password: 'WrongPass123' });

      expect(res.status).to.equal(401);
      expect(res.body.message).to.equal('Invalid email or password');
    });

    it('returns 400 for an invalid email format', async () => {
      const res = await request(app)
        .post('/auth/login')
        .send({ email: 'nope', password: PASSWORD });

      expect(res.status).to.equal(400);
      expect(executeStub.called).to.equal(false);
    });
  });
}); 