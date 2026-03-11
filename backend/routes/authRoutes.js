import express from 'express';
import { registerUser, verifyOtp, loginUser, resendOtp, adminLogin } from '../controllers/authController.js';
import { backfillPlayerUIDs } from '../controllers/uidBackfill.js';
import { loginAdmin, setupAdmin } from '../controllers/adminAuthController.js';
import { authRateLimiter, verifyRateLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

router.post('/register', authRateLimiter, registerUser);
router.post('/login', loginUser);
router.post('/verify', verifyRateLimiter, verifyOtp);
router.post('/resend-otp', authRateLimiter, resendOtp);

// Admin Login with OTP
router.post('/admin-login', adminLogin);

// Admin Domain Routes
router.post('/admin/login', loginAdmin);
router.post('/admin/setup', setupAdmin);

// UTILITY: Backfill UIDs for existing players (Run once if migrating)
router.post('/admin/backfill-uids', backfillPlayerUIDs);

export default router;
