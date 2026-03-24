import express from 'express';
import apiKeyRoutes from './apiKeyRoutes.js';
import admin2faRoutes from './admin2faRoutes.js';

const router = express.Router();

// Group all admin-specific routes under /api/admin
router.use('/api-keys', apiKeyRoutes);
router.use('/2fa', admin2faRoutes);

export default router;
