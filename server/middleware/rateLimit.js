import rateLimit from 'express-rate-limit';

// General auth endpoint limiter
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,  // 15 minutes
  max: 2000,                    // 20 requests per window per IP
  message: { error: 'Too many requests from this IP. Please try again in 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// OTP request limiter — stricter
export const otpRequestLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,  // 1 hour
  max: 5,                     // 5 OTP sends per hour per IP
  message: { error: 'Too many OTP requests. Please wait before requesting a new code.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// OTP verify limiter — most strict
export const otpVerifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,  // 15 minutes
  max: 15,                    // 15 verify attempts per 15 min
  message: { error: 'Too many verification attempts. Please request a new code.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Google auth limiter
export const googleAuthLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { error: 'Too many Google auth attempts. Please try again shortly.' },
  standardHeaders: true,
  legacyHeaders: false,
});
