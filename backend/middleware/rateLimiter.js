import rateLimit from 'express-rate-limit';

// Rate limiter for OTP requests (Signup and Resend)
export const authRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 5, // Limit each IP to 5 requests per windowMs
    message: {
        message: 'Too many security requests from this IP. Please try again after 15 minutes.'
    },
    standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
    legacyHeaders: false, // Disable the `X-RateLimit-*` headers
});

// Rate limiter for OTP verification attempts
export const verifyRateLimiter = rateLimit({
    windowMs: 10 * 60 * 1000, // 10 minutes
    max: 10, // Limit each IP to 10 verification attempts per windowMs
    message: {
        message: 'Too many verification attempts. Security lockout active for 10 minutes.'
    },
    standardHeaders: true,
    legacyHeaders: false,
});
