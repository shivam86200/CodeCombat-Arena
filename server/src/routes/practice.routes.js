const express = require('express');
const router = express.Router();
const practiceController = require('../controllers/practiceController');
const { authRequired } = require('../middleware/auth');

// All practice endpoints require authentication
router.use(authRequired);

router.get('/configure-info', practiceController.getConfigureInfo);
router.post('/start', practiceController.startPracticeSession);
router.get('/history', practiceController.getPracticeHistory);
router.get('/stats', practiceController.getUserStats);
router.get('/daily-challenge', practiceController.getDailyChallenge);

// Practice Session active routes
router.get('/:sessionId', practiceController.getPracticeSession);
router.post('/:sessionId/run', practiceController.runCode);
router.post('/:sessionId/submit', practiceController.submitCode);
router.post('/:sessionId/complete', practiceController.completePracticeSession);
router.post('/:sessionId/abandon', practiceController.abandonPracticeSession);

module.exports = router;
