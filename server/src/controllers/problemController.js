const Problem = require('../models/Problem');
const ProblemBookmark = require('../models/ProblemBookmark');
const ProblemNote = require('../models/ProblemNote');
const PracticeSession = require('../models/PracticeSession');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/AppError');

/**
 * GET /api/problems
 * Query params: page, limit, topic, difficulty, search, status, sort
 */
exports.getProblems = catchAsync(async (req, res, next) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 20));
  const skip = (page - 1) * limit;

  const { topic, difficulty, search, status, sort } = req.query;

  const query = { isActive: true };

  // Topic filter
  if (topic && topic !== 'All Topics' && topic !== 'All') {
    if (Array.isArray(topic)) {
      query.topics = { $in: topic };
    } else {
      query.topics = topic;
    }
  }

  // Difficulty filter
  if (difficulty && difficulty !== 'All' && difficulty !== 'Mixed Difficulty') {
    if (Array.isArray(difficulty)) {
      query.difficulty = { $in: difficulty };
    } else {
      query.difficulty = difficulty;
    }
  }

  // Search filter
  if (search && search.trim()) {
    const s = search.trim();
    query.$or = [
      { title: { $regex: s, $options: 'i' } },
      { tags: { $regex: s, $options: 'i' } },
      { description: { $regex: s, $options: 'i' } },
    ];
  }

  // Status filter (Requires user context)
  if (req.user && status && status !== 'all') {
    const userSessions = await PracticeSession.find({ userId: req.user._id })
      .select('solutions')
      .lean();

    const solvedIds = new Set();
    const attemptedIds = new Set();

    for (const s of userSessions) {
      for (const sol of s.solutions || []) {
        if (sol.problemId) {
          attemptedIds.add(String(sol.problemId));
          if (sol.status === 'passed') solvedIds.add(String(sol.problemId));
        }
      }
    }

    if (status === 'solved') {
      query._id = { $in: Array.from(solvedIds) };
    } else if (status === 'attempted') {
      const onlyAttempted = Array.from(attemptedIds).filter(id => !solvedIds.has(id));
      query._id = { $in: onlyAttempted };
    } else if (status === 'unattempted') {
      query._id = { $nin: Array.from(attemptedIds) };
    }
  }

  // Sort
  let sortOption = { popularity: -1, createdAt: -1 };
  if (sort === 'diff_asc') sortOption = { difficulty: 1, popularity: -1 };
  else if (sort === 'diff_desc') sortOption = { difficulty: -1, popularity: -1 };
  else if (sort === 'newest') sortOption = { createdAt: -1 };
  else if (sort === 'popularity') sortOption = { popularity: -1 };
  else if (sort === 'recommended') sortOption = { popularity: -1, acceptanceRate: -1 };

  const [problems, total] = await Promise.all([
    Problem.find(query)
      .sort(sortOption)
      .skip(skip)
      .limit(limit)
      .select('-hiddenTestCases')
      .lean(),
    Problem.countDocuments(query),
  ]);

  // Enhance with user solved / bookmarked status if authenticated
  let userSolvedSet = new Set();
  let userAttemptedSet = new Set();
  let userBookmarkSet = new Set();

  if (req.user) {
    const [userSessions, userBookmarks] = await Promise.all([
      PracticeSession.find({ userId: req.user._id }).select('solutions').lean(),
      ProblemBookmark.find({ userId: req.user._id }).select('problemId').lean(),
    ]);

    for (const s of userSessions) {
      for (const sol of s.solutions || []) {
        if (sol.problemId) {
          userAttemptedSet.add(String(sol.problemId));
          if (sol.status === 'passed') userSolvedSet.add(String(sol.problemId));
        }
      }
    }

    for (const b of userBookmarks) {
      userBookmarkSet.add(String(b.problemId));
    }
  }

  const enhancedProblems = problems.map(p => {
    const pid = String(p._id);
    return {
      ...p,
      isSolved: userSolvedSet.has(pid),
      isAttempted: userAttemptedSet.has(pid),
      isBookmarked: userBookmarkSet.has(pid),
    };
  });

  res.status(200).json({
    status: 'success',
    data: {
      problems: enhancedProblems,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    },
  });
});

/**
 * GET /api/problems/:slugOrId
 */
exports.getProblemById = catchAsync(async (req, res, next) => {
  const { slugOrId } = req.params;

  const isObjectId = mongoose.Types.ObjectId.isValid(slugOrId);
  const filter = isObjectId ? { _id: slugOrId } : { slug: slugOrId };

  const problem = await Problem.findOne(filter)
    .select('-hiddenTestCases')
    .lean();

  if (!problem) {
    return next(new AppError('Problem not found', 404));
  }

  let isBookmarked = false;
  let userNote = '';

  if (req.user) {
    const [bookmark, note] = await Promise.all([
      ProblemBookmark.findOne({ userId: req.user._id, problemId: problem._id }).lean(),
      ProblemNote.findOne({ userId: req.user._id, problemId: problem._id }).lean(),
    ]);
    isBookmarked = !!bookmark;
    userNote = note ? note.note : '';
  }

  res.status(200).json({
    status: 'success',
    data: {
      problem: {
        ...problem,
        isBookmarked,
        userNote,
      },
    },
  });
});

/**
 * POST /api/problems/:id/bookmark
 */
exports.toggleBookmark = catchAsync(async (req, res, next) => {
  const problemId = req.params.id;
  const userId = req.user._id;

  const existing = await ProblemBookmark.findOne({ userId, problemId });

  if (existing) {
    await ProblemBookmark.deleteOne({ _id: existing._id });
    return res.status(200).json({
      status: 'success',
      data: { isBookmarked: false, message: 'Bookmark removed' },
    });
  }

  await ProblemBookmark.create({ userId, problemId });
  res.status(200).json({
    status: 'success',
    data: { isBookmarked: true, message: 'Problem bookmarked' },
  });
});

/**
 * GET /api/problems/bookmarks/list
 */
exports.getBookmarks = catchAsync(async (req, res, next) => {
  const bookmarks = await ProblemBookmark.find({ userId: req.user._id })
    .populate({
      path: 'problemId',
      select: '-hiddenTestCases',
    })
    .sort({ createdAt: -1 })
    .lean();

  const problems = bookmarks
    .filter(b => b.problemId)
    .map(b => ({
      ...b.problemId,
      bookmarkedAt: b.createdAt,
      isBookmarked: true,
    }));

  res.status(200).json({
    status: 'success',
    data: {
      problems,
      total: problems.length,
    },
  });
});

/**
 * POST /api/problems/:id/notes
 */
exports.saveNote = catchAsync(async (req, res, next) => {
  const problemId = req.params.id;
  const userId = req.user._id;
  const { note } = req.body;

  const savedNote = await ProblemNote.findOneAndUpdate(
    { userId, problemId },
    { $set: { note: note || '' } },
    { upsert: true, new: true }
  );

  res.status(200).json({
    status: 'success',
    data: {
      note: savedNote.note,
      message: 'Note saved successfully',
    },
  });
});

/**
 * GET /api/problems/meta/topics
 */
exports.getTopicsMetadata = catchAsync(async (req, res, next) => {
  const stats = await Problem.aggregate([
    { $match: { isActive: true } },
    { $unwind: '$topics' },
    { $group: { _id: '$topics', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
  ]);

  res.status(200).json({
    status: 'success',
    data: {
      topics: stats.map(s => ({ name: s._id, count: s.count })),
    },
  });
});
