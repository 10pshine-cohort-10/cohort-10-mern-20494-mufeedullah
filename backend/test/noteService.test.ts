import { expect } from 'chai';
import sinon from 'sinon';
import { pool } from '../src/config/db';
import { NoteRow } from '../src/repositories/noteRepository';
import * as noteService from '../src/services/noteService';
import { AppError } from '../src/utils/AppError';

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

async function getError(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  return undefined;
}

describe('noteService', () => {
  let executeStub: sinon.SinonStub;

  beforeEach(() => {
    executeStub = sinon.stub(pool, 'execute') as unknown as sinon.SinonStub;
  });

  afterEach(() => {
    sinon.restore();
  });

  describe('listNotes', () => {
    it('returns the notes of the given user', async () => {
      const notes = [makeNote({ id: 1 }), makeNote({ id: 2 })];
      executeStub.resolves([notes, []]);

      const result = await noteService.listNotes(USER_ID);

      expect(result).to.deep.equal(notes);
      expect(executeStub.firstCall.args[1]).to.deep.equal([USER_ID]);
    });
  });

  describe('getNote', () => {
    it('returns the note when it belongs to the user', async () => {
      const note = makeNote({ id: 5 });
      executeStub.resolves([[note], []]);

      const result = await noteService.getNote(5, USER_ID);

      expect(result).to.deep.equal(note);
      expect(executeStub.firstCall.args[1]).to.deep.equal([5, USER_ID]);
    });

    it('throws 404 when the note is not found for this user', async () => {
      executeStub.resolves([[], []]);

      const error = await getError(noteService.getNote(5, USER_ID));

      expect(error).to.be.instanceOf(AppError);
      expect((error as AppError).statusCode).to.equal(404);
      expect((error as AppError).message).to.equal('Note not found');
    });
  });

  describe('createNote', () => {
    it('inserts the note and returns the saved note', async () => {
      const saved = makeNote({ id: 9, title: 'Ideas', content: '<p>New</p>' });
      executeStub.onFirstCall().resolves([{ insertId: 9 }, []]);
      executeStub.onSecondCall().resolves([[saved], []]);

      const result = await noteService.createNote(USER_ID, 'Ideas', '<p>New</p>');

      expect(result).to.deep.equal(saved);
      expect(executeStub.callCount).to.equal(2);
      expect(executeStub.firstCall.args[1]).to.deep.equal([USER_ID, 'Ideas', '<p>New</p>']);
    });
  });

  describe('updateNote', () => {
    it('updates an owned note and returns the new version', async () => {
      const before = makeNote({ id: 3, title: 'Old' });
      const after = makeNote({ id: 3, title: 'New' });
      executeStub.onCall(0).resolves([[before], []]);
      executeStub.onCall(1).resolves([{ affectedRows: 1 }, []]);
      executeStub.onCall(2).resolves([[after], []]);

      const result = await noteService.updateNote(3, USER_ID, 'New', '<p>x</p>');

      expect(result.title).to.equal('New');
      expect(executeStub.callCount).to.equal(3);
      expect(executeStub.secondCall.args[1]).to.deep.equal(['New', '<p>x</p>', 3, USER_ID]);
    });

    it('throws 404 and does not update when the note is not owned', async () => {
      executeStub.resolves([[], []]);

      const error = await getError(noteService.updateNote(3, USER_ID, 'New', 'x'));

      expect((error as AppError).statusCode).to.equal(404);
      expect(executeStub.callCount).to.equal(1);
    });
  });

  describe('deleteNote', () => {
    it('deletes an owned note', async () => {
      executeStub.onCall(0).resolves([[makeNote({ id: 4 })], []]);
      executeStub.onCall(1).resolves([{ affectedRows: 1 }, []]);

      await noteService.deleteNote(4, USER_ID);

      expect(executeStub.callCount).to.equal(2);
      expect(executeStub.secondCall.args[1]).to.deep.equal([4, USER_ID]);
    }); 

    it('throws 404 and does not delete when the note is not owned', async () => {
      executeStub.resolves([[], []]);

      const error = await getError(noteService.deleteNote(4, USER_ID));

      expect((error as AppError).statusCode).to.equal(404);
      expect(executeStub.callCount).to.equal(1);
    });
  });
}); 