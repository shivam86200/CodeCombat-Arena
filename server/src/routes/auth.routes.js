const express        = require('express');
const authController = require('../controllers/authController');
const { authRequired } = require('../middleware/auth');
const validate = require('../middleware/validate');
const Joi = require('joi');
const rateLimit = require('express-rate-limit');

// Rate limiter for forgot password to prevent spam (max 5 requests per hour)
const forgotPasswordLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  limit: 5, 
  message: { status: 'error', message: 'Too many password reset requests from this IP, please try again after an hour.' },
  standardHeaders: 'draft-7',
  legacyHeaders: false,
});

const router = express.Router();

/* ── Schemas ──────────────────────────────────────────── */
const registerSchema = Joi.object({
  name: Joi.string().min(2).max(50).required(),
  username: Joi.string().min(3).max(30).required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(6).required(),
});

const loginSchema = Joi.object({
  email: Joi.string().required(), // accepts email OR username
  password: Joi.string().required(),
});

const forgotPasswordSchema = Joi.object({
  email: Joi.string().email().required(),
});

const verifyOTPSchema = Joi.object({
  email: Joi.string().email().required(),
  otp: Joi.string().length(6).required(),
});

const resetPasswordSchema = Joi.object({
  email: Joi.string().email().required(),
  otp: Joi.string().length(6).required(),
  password: Joi.string()
    .min(8)
    .pattern(new RegExp('(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[^a-zA-Z0-9])'))
    .required()
    .messages({
      'string.pattern.base': 'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character.',
      'string.min': 'Password must be at least 8 characters long.'
    }),
});

// Public routes
router.post('/register', validate(registerSchema), authController.register);
router.post('/reset', authController.resetDB);
router.post('/set-password', authController.setPassword);
router.post('/login', validate(loginSchema), authController.login);
router.post('/logout',   authController.logout);

// Forgot Password routes
router.post('/forgot-password', forgotPasswordLimiter, validate(forgotPasswordSchema), authController.forgotPassword);
router.post('/verify-otp', validate(verifyOTPSchema), authController.verifyOTP);
router.post('/reset-password', validate(resetPasswordSchema), authController.resetPassword);

// Google OAuth routes
router.get('/google', authController.googleAuth);
router.get('/google/callback', authController.googleCallback);
router.post('/firebase', authController.firebaseLogin);

// Protected routes
router.get('/me', authRequired, authController.getMe);

module.exports = router;
