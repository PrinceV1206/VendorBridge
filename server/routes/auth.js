import { Router } from 'express';
import { authLimiter, otpRequestLimiter, otpVerifyLimiter, googleAuthLimiter } from '../middleware/rateLimit.js';
import { authenticate } from '../middleware/auth.js';
import {
  register, login, verifyOtp, resendOtp,
  googleAuth, refreshAccessToken, logout, getMe,
} from '../controllers/auth.controller.js';

const router = Router();

router.post('/register',    authLimiter,       register);
router.post('/login',       authLimiter,       login);
router.post('/verify-otp',  otpVerifyLimiter,  verifyOtp);
router.post('/resend-otp',  otpRequestLimiter, resendOtp);
router.post('/google',      googleAuthLimiter, googleAuth);
router.post('/refresh',     refreshAccessToken);
router.post('/logout',      logout);
router.get('/me',           authenticate,      getMe);

export default router;
