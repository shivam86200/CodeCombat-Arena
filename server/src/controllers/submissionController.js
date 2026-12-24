const crypto = require('crypto');
const Submission = require('../models/Submission');
const Problem = require('../models/Problem');
const { submissionQueue } = require('../execution/queue/submissionQueue');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/AppError');

/**
 * POST /api/submissions
 * Asynchronously enqueue a code submission for evaluation
 */
exports.createSubmission = catchAsync(async (req, res, next) => {
  const { code, language, problemId, matchId, tournamentId } = req.body;

  if (!code || !code.trim()) {
    return next(new AppError('Source code is required.', 400));
  }
  if (!language) {
    return next(new AppError('Language is required.', 400));
  }
  if (!problemId && !matchId && !tournamentId) {
    return next(new AppError('A valid problemId, matchId, or tournamentId is required.', 400));
  }

  // Generate source hash for deduplication/audit
  const sourceHash = crypto.createHash('sha256').update(code.trim()).digest('hex');

  // Verify problem if provided
  let problem = null;
  if (problemId) {
    problem = await Problem.findOne({
      $or: [
        { slug: problemId },
        { _id: problemId.match(/^[0-9a-fA-F]{24}$/) ? problemId : null }
      ]
    }).select('_id title slug');

    if (!problem) {
      return next(new AppError('Problem not found.', 404));
    }
  }

  // Create persistent submission record
  const submission = await Submission.create({
    userId: req.user._id,
    problemId: problem ? problem._id : undefined,
    matchId: matchId || undefined,
    tournamentId: tournamentId || undefined,
    code,
    language,
    status: 'QUEUED',
    resultSummary: 'QUEUED',
    sourceHash,
  });

  // Enqueue job in asynchronous submission queue
  const job = submissionQueue.enqueue({
    submissionId: submission._id,
    userId: req.user._id,
    problemId: problem ? (problem.slug || problem._id) : problemId,
    matchId,
    tournamentId,
    code,
    language,
    mode: 'submit'
  });

  // Attach job ID to submission record
  submission.jobId = job.id;
  await submission.save();

  res.status(201).json({
    status: 'success',
    data: {
      submissionId: submission._id,
      jobId: job.id,
      status: 'QUEUED',
      createdAt: submission.createdAt
    }
  });
});

/**
 * GET /api/submissions/:id
 * Retrieve submission details and status
 */
exports.getSubmission = catchAsync(async (req, res, next) => {
  const { id } = req.params;

  const submission = await Submission.findById(id)
    .populate('problemId', 'title slug difficulty')
    .lean();

  if (!submission) {
    return next(new AppError('Submission not found.', 404));
  }

  // Authorization check: ensure user owns this submission
  if (String(submission.userId) !== String(req.user._id)) {
    return next(new AppError('You do not have permission to view this submission.', 403));
  }

  // Check queue status if still pending
  let liveJob = null;
  if (submission.jobId) {
    liveJob = submissionQueue.getJob(submission.jobId);
  }

  res.status(200).json({
    status: 'success',
    data: {
      submission,
      jobStage: liveJob ? liveJob.stage : null
    }
  });
});

/**
 * GET /api/submissions/my
 * Retrieve current user's submission history
 */
exports.getMySubmissions = catchAsync(async (req, res, next) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 15));
  const skip = (page - 1) * limit;

  const filter = { userId: req.user._id };
  if (req.query.problemId) {
    filter.problemId = req.query.problemId;
  }

  const [submissions, total] = await Promise.all([
    Submission.find(filter)
      .populate('problemId', 'title slug difficulty')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Submission.countDocuments(filter)
  ]);

  res.status(200).json({
    status: 'success',
    data: {
      submissions,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    }
  });
});
