import bcrypt from 'bcrypt';
import { expect } from 'chai';
import jwt from 'jsonwebtoken';
import sinon from 'sinon';
import { pool } from '../src/config/db';
import { UserRow } from '../src/repositories/userRepository';
import * as authService from '../src/services/authService';
import { AppError } from '../src/utils/AppError';

const PASSWORD = 'Test12345';

function makeUser(passwordHash: string, overrides: Partial<UserRow> = {}): UserRow {
  return {
    id: 3,
    name: 'Test User',
    email: 'test@example.com',
    password_hash: passwordHash,
    created_at: new Date('2026-01-01T10:00:00Z'),
    ...overrides,
  } as unknown as UserRow;
}

async function getError(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  return undefined;
}

describe('authService', () => {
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

  describe('signup', () => {
    it('creates a user and stores a hashed password', async () => {
      executeStub.onFirstCall().resolves([[], []]);
      executeStub.onSecondCall().resolves([{ insertId: 11 }, []]);

      const result = await authService.signup('Ali', 'ali@example.com', PASSWORD);

      expect(result).to.deep.equal({ id: 11, name: 'Ali', email: 'ali@example.com' });

      const storedHash = executeStub.secondCall.args[1][2] as string;
      expect(storedHash).to.not.equal(PASSWORD);
      expect(await bcrypt.compare(PASSWORD, storedHash)).to.equal(true);
    });

    it('throws 409 when the email is already registered', async () => {
      executeStub.resolves([[makeUser(passwordHash)], []]);

      const error = await getError(authService.signup('Ali', 'test@example.com', PASSWORD));

      expect(error).to.be.instanceOf(AppError);
      expect((error as AppError).statusCode).to.equal(409);
      expect((error as AppError).message).to.equal('Email is already registered');
      expect(executeStub.callCount).to.equal(1);
    });
  });

  describe('login', () => {
    it('returns a valid token and the public user for correct credentials', async () => {
      executeStub.resolves([[makeUser(passwordHash)], []]);

      const result = await authService.login('test@example.com', PASSWORD);

      expect(result.user).to.deep.equal({ id: 3, name: 'Test User', email: 'test@example.com' });
      expect(result.user).to.not.have.property('password_hash');

      const payload = jwt.verify(result.token, 'test-secret') as jwt.JwtPayload;
      expect(payload.userId).to.equal(3);
    });

    it('throws 401 when the email does not exist', async () => {
      executeStub.resolves([[], []]);

      const error = await getError(authService.login('nobody@example.com', PASSWORD));

      expect((error as AppError).statusCode).to.equal(401);
      expect((error as AppError).message).to.equal('Invalid email or password');
    });

    it('throws 401 when the password is wrong', async () => {
      executeStub.resolves([[makeUser(passwordHash)], []]);

      const error = await getError(authService.login('test@example.com', 'WrongPass123'));

      expect((error as AppError).statusCode).to.equal(401);
      expect((error as AppError).message).to.equal('Invalid email or password');
    });

    it('throws 500 when JWT_SECRET is not configured', async () => {
      executeStub.resolves([[makeUser(passwordHash)], []]);
      const originalSecret = process.env.JWT_SECRET;
      delete process.env.JWT_SECRET;

      try {
        const error = await getError(authService.login('test@example.com', PASSWORD));

        expect((error as AppError).statusCode).to.equal(500);
      } finally {
        process.env.JWT_SECRET = originalSecret;
      }
    });
  }); 
});  