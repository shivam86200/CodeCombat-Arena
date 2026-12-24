const express = require('express');
const submissionController = require('../controllers/submissionController');
const { authRequired } = require('../middleware/auth');

const router = express.Router();

router.use(authRequired);

router.post('/', submissionController.createSubmission);
router.get('/my', submissionController.getMySubmissions);
router.get('/:id', submissionController.getSubmission);

module.exports = router;
