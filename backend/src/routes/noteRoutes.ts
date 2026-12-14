import { Router } from 'express';
import { authenticate } from '../middleware/authenticate';
import {
  createNote,
  deleteNote,
  getNote,
  listNotes,
  updateNote,
} from '../controllers/noteController';

const router = Router();

router.use(authenticate);

router.post('/', createNote);
router.get('/', listNotes);
router.get('/:id', getNote);
router.put('/:id', updateNote);
router.delete('/:id', deleteNote);

export default router; 