import express from 'express';
import { listBackups, createBackup, restoreBackup, downloadBackup, deleteBackup } from '../controllers/backupController.js';
import { protect, admin } from '../middleware/authMiddleware.js';

const router = express.Router();

// All backup routes require authentication and admin clearance
router.use(protect);
router.use(admin);

router.get('/list', listBackups);
router.post('/create', createBackup);
router.post('/restore', restoreBackup);
router.get('/download/:backupId', downloadBackup);
router.delete('/:backupId', deleteBackup);

export default router;
