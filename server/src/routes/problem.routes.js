const express = require('express');
const router = express.Router();
const problemController = require('../controllers/problemController');
const { authRequired } = require('../middleware/auth');

// Optional auth helper middleware for public problem queries that still check user state
const optionalAuth = async (req, res, next) => {
  const jwt = require('jsonwebtoken');
  const User = require('../models/User');
  try {
    let token;
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    } else if (req.cookies && req.cookies.jwt) {
      token = req.cookies.jwt;
    }
    if (token) {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = await User.findById(decoded.id);
    }
  } catch (e) {
    // Ignore invalid token on optional routes
  }
  next();
};

// Public with optional auth
router.get('/', optionalAuth, problemController.getProblems);
router.get('/meta/topics', problemController.getTopicsMetadata);
router.get('/:slugOrId', optionalAuth, problemController.getProblemById);

// Protected routes (Bookmarks and Notes)
router.use(authRequired);
router.get('/bookmarks/list', problemController.getBookmarks);
router.post('/:id/bookmark', problemController.toggleBookmark);
router.post('/:id/notes', problemController.saveNote);

module.exports = router;
