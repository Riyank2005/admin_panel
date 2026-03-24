import express from 'express';
import {
    createReport,
    getMyReports,
    submitAppeal,
    getAllReports,
    updateReportStatus,
    resolveReport
} from '../controllers/reportController.js';

import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect); // Protect all report routes

router.route('/')
    .post(createReport)
    .get(getAllReports); // Note: Admin check should ideally be here if used by admins

router.get('/my-reports', getMyReports);
router.put('/:id/appeal', submitAppeal);

// Admin only routes
router.patch('/:id/status', updateReportStatus);
router.post('/:id/resolve', resolveReport);


export default router;
