const mongoose = require('mongoose');
const Problem = require('../models/Problem');
const PracticeSession = require('../models/PracticeSession');
const User = require('../models/User');
const judgeService = require('../services/judgeService');
const practiceService = require('../services/practiceService');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/AppError');

/**
 * GET /api/practice/configure-info
 */
exports.getConfigureInfo = catchAsync(async (req, res, next) => {
  const [totalProblems, topicCounts, diffCounts, userWeakness] = await Promise.all([
    Problem.countDocuments({ isActive: true }),
    Problem.aggregate([
      { $match: { isActive: true } },
      { $unwind: '$topics' },
      { $group: { _id: '$topics', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    Problem.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$difficulty', count: { $sum: 1 } } },
    ]),
    practiceService.detectUserWeakTopics(req.user._id),
  ]);

  const topicsMap = {};
  topicCounts.forEach(t => { topicsMap[t._id] = t.count; });

  const diffMap = {};
  diffCounts.forEach(d => { diffMap[d._id] = d.count; });

  res.status(200).json({
    status: 'success',
    data: {
      totalProblems,
      topicsMap,
      diffMap,
      weakTopics: userWeakness.weakTopics,
      weakTopicDetails: userWeakness.weakTopicDetails,
      strongTopics: userWeakness.strongTopics,
      defaultQuestionCount: 5,
    },
  });
});

/**
 * POST /api/practice/start
 */
exports.startPracticeSession = catchAsync(async (req, res, next) => {
  const userId = req.user._id;
  let {
    mode = 'standard',
    selectedTopics = [],
    difficulties = ['Medium'],
    count = 5,
    timeLimit = 0,
    includePreviouslySolved = false,
  } = req.body;

  count = Math.max(1, Math.min(25, parseInt(count) || 5));

  // Handle AI Smart Practice mode
  let aiRecommendation = null;
  if (mode === 'ai_smart') {
    aiRecommendation = await practiceService.generateAiPracticeRecommendation(userId);
    selectedTopics = aiRecommendation.recommendedTopics;
    difficulties = ['Easy', 'Medium', 'Hard'];
    count = aiRecommendation.suggestedCount || 5;
  }

  // Select questions using our backend engine
  const questionIds = await practiceService.selectQuestions({
    userId,
    mode,
    selectedTopics,
    difficulties,
    count,
    includePreviouslySolved,
  });

  if (!questionIds || questionIds.length === 0) {
    return next(new AppError('No problems match your configuration. Please select different topics or difficulties.', 400));
  }

  const problems = await Problem.find({ _id: { $in: questionIds } })
    .select('difficulty')
    .lean();

  // Auto time limit calculation
  let effectiveTimeLimit = parseInt(timeLimit) || 0;
  if (timeLimit === 'auto' || effectiveTimeLimit === -1) {
    effectiveTimeLimit = practiceService.calculateAutoTime(problems);
  }

  // Prepare solutions array
  const solutions = questionIds.map(qid => ({
    problemId: qid,
    code: '',
    language: 'javascript',
    status: 'unattempted',
    score: 0,
    passedCount: 0,
    totalCount: 0,
    timeTakenSeconds: 0,
  }));

  const session = await PracticeSession.create({
    userId,
    mode,
    selectedTopics,
    difficulty: difficulties,
    questionIds,
    totalQuestions: questionIds.length,
    currentQuestionIndex: 0,
    timeLimit: effectiveTimeLimit,
    status: 'in_progress',
    startedAt: new Date(),
    solutions,
    aiRecommendation: aiRecommendation || undefined,
  });

  const populatedSession = await PracticeSession.findById(session._id)
    .populate({
      path: 'questionIds',
      select: '-hiddenTestCases',
    })
    .lean();

  res.status(201).json({
    status: 'success',
    data: {
      session: populatedSession,
    },
  });
});

/**
 * GET /api/practice/:sessionId
 */
exports.getPracticeSession = catchAsync(async (req, res, next) => {
  const { sessionId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(sessionId)) {
    return next(new AppError('Invalid session ID format', 400));
  }

  const session = await PracticeSession.findOne({
    _id: sessionId,
    userId: req.user._id,
  })
    .populate({
      path: 'questionIds',
      select: '-hiddenTestCases',
    })
    .lean();

  if (!session) {
    return next(new AppError('Practice session not found or access denied', 404));
  }

  res.status(200).json({
    status: 'success',
    data: {
      session,
    },
  });
});

/**
 * POST /api/practice/:sessionId/run
 * Non-evaluating test case runner
 */
exports.runCode = catchAsync(async (req, res, next) => {
  const { sessionId } = req.params;
  const { problemId, code, language = 'javascript', customTestCases } = req.body;

  if (!code || !code.trim()) {
    return next(new AppError('Please provide code to run', 400));
  }

  const result = await judgeService.judge({
    problemId,
    code,
    language,
    mode: 'run',
    customTestCases,
  });

  res.status(200).json({
    status: 'success',
    data: result,
  });
});

/**
 * POST /api/practice/:sessionId/submit
 * Evaluate solution against all test cases and record progress
 */
exports.submitCode = catchAsync(async (req, res, next) => {
  const { sessionId } = req.params;
  const { problemId, code, language = 'javascript', elapsedSeconds = 0 } = req.body;

  const session = await PracticeSession.findOne({
    _id: sessionId,
    userId: req.user._id,
  });

  if (!session) {
    return next(new AppError('Session not found', 404));
  }

  if (session.status === 'completed' || session.status === 'abandoned') {
    return next(new AppError('This practice session is already finished', 400));
  }

  // Judge solution
  const judgeResult = await judgeService.judge({
    problemId,
    code,
    language,
    mode: 'submit',
  });

  const isPassed = judgeResult.passed === judgeResult.total && judgeResult.total > 0;
  const newStatus = isPassed ? 'passed' : 'failed';

  // Find solution slot in session
  const solIndex = session.solutions.findIndex(
    s => String(s.problemId) === String(problemId)
  );

  let wasAlreadyPassed = false;
  if (solIndex >= 0) {
    wasAlreadyPassed = session.solutions[solIndex].status === 'passed';
    session.solutions[solIndex].code = code;
    session.solutions[solIndex].language = language;
    session.solutions[solIndex].status = newStatus;
    session.solutions[solIndex].score = judgeResult.score;
    session.solutions[solIndex].passedCount = judgeResult.passed;
    session.solutions[solIndex].totalCount = judgeResult.total;
    session.solutions[solIndex].timeTakenSeconds = elapsedSeconds;
    session.solutions[solIndex].lastSubmittedAt = new Date();
  }

  // Recalculate session totals
  const totalSolved = session.solutions.filter(s => s.status === 'passed').length;
  session.solvedCount = totalSolved;
  session.accuracy = Math.round((totalSolved / session.totalQuestions) * 100);
  session.overallScore = Math.round(
    session.solutions.reduce((sum, s) => sum + (s.score || 0), 0) / session.totalQuestions
  );

  // Gamification: Award XP and Coins on first successful solve
  let coinsAwarded = 0;
  let xpAwarded = 0;

  if (isPassed && !wasAlreadyPassed) {
    coinsAwarded = 10;
    xpAwarded = 50;
    session.coinsEarned += coinsAwarded;
    session.xpEarned += xpAwarded;

    await User.findByIdAndUpdate(req.user._id, {
      $inc: { coins: coinsAwarded, wins: 1 },
    });
  }

  await session.save();

  res.status(200).json({
    status: 'success',
    data: {
      judgeResult,
      sessionProgress: {
        solvedCount: session.solvedCount,
        totalQuestions: session.totalQuestions,
        accuracy: session.accuracy,
        overallScore: session.overallScore,
        coinsAwarded,
        xpAwarded,
      },
    },
  });
});

/**
 * POST /api/practice/:sessionId/complete
 * Finalize session and generate results + recommendations
 */
exports.completePracticeSession = catchAsync(async (req, res, next) => {
  const { sessionId } = req.params;
  const { elapsedSeconds = 0 } = req.body;

  const session = await PracticeSession.findOne({
    _id: sessionId,
    userId: req.user._id,
  }).populate('questionIds', 'title difficulty topics slug acceptanceRate');

  if (!session) {
    return next(new AppError('Session not found', 404));
  }

  session.status = 'completed';
  session.completedAt = new Date();
  session.elapsedSeconds = elapsedSeconds || session.elapsedSeconds;

  const solved = session.solutions.filter(s => s.status === 'passed').length;
  session.solvedCount = solved;
  session.accuracy = Math.round((solved / session.totalQuestions) * 100);

  // Bonus for perfect session
  let completionBonusCoins = 0;
  let completionBonusXp = 0;
  if (solved === session.totalQuestions && solved > 0) {
    completionBonusCoins = 25;
    completionBonusXp = 100;
    session.coinsEarned += completionBonusCoins;
    session.xpEarned += completionBonusXp;

    await User.findByIdAndUpdate(req.user._id, {
      $inc: { coins: completionBonusCoins },
    });
  }

  // Detect strong and weak areas from this session
  const topicStats = {};
  for (const sol of session.solutions) {
    const prob = session.questionIds.find(q => String(q._id) === String(sol.problemId));
    if (!prob || !prob.topics) continue;
    for (const t of prob.topics) {
      if (!topicStats[t]) topicStats[t] = { total: 0, passed: 0 };
      topicStats[t].total++;
      if (sol.status === 'passed') topicStats[t].passed++;
    }
  }

  const strongAreas = [];
  const weakAreas = [];

  for (const [t, s] of Object.entries(topicStats)) {
    const pct = Math.round((s.passed / s.total) * 100);
    if (pct >= 80) strongAreas.push(t);
    else if (pct < 60) weakAreas.push(t);
  }

  let nextRecommendation = 'Great work! Keep practicing to maintain your streak.';
  if (weakAreas.length > 0) {
    nextRecommendation = `Your ${weakAreas.slice(0, 2).join(' & ')} accuracy indicates these areas need more practice. We recommend 3 more problems focusing on them.`;
  } else if (strongAreas.length > 0) {
    nextRecommendation = `Strong performance in ${strongAreas.slice(0, 2).join(' & ')}! Challenge yourself with higher difficulty or new topics.`;
  }

  session.aiRecommendation = {
    explanation: nextRecommendation,
    strongTopics: strongAreas,
    weakTopics: weakAreas,
    recommendedTopics: weakAreas.length > 0 ? weakAreas : ['Dynamic Programming', 'Graphs'],
  };

  await session.save();

  res.status(200).json({
    status: 'success',
    data: {
      session,
      summary: {
        totalQuestions: session.totalQuestions,
        solvedCount: session.solvedCount,
        accuracy: session.accuracy,
        overallScore: session.overallScore,
        elapsedSeconds: session.elapsedSeconds,
        coinsEarned: session.coinsEarned,
        xpEarned: session.xpEarned,
        strongAreas,
        weakAreas,
        nextRecommendation,
      },
    },
  });
});

/**
 * POST /api/practice/:sessionId/abandon
 */
exports.abandonPracticeSession = catchAsync(async (req, res, next) => {
  const { sessionId } = req.params;

  const session = await PracticeSession.findOneAndUpdate(
    { _id: sessionId, userId: req.user._id },
    { $set: { status: 'abandoned', completedAt: new Date() } },
    { new: true }
  );

  if (!session) {
    return next(new AppError('Session not found', 404));
  }

  res.status(200).json({
    status: 'success',
    data: { message: 'Practice session abandoned', session },
  });
});

/**
 * GET /api/practice/history
 */
exports.getPracticeHistory = catchAsync(async (req, res, next) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 10));
  const skip = (page - 1) * limit;

  const [sessions, total] = await Promise.all([
    PracticeSession.find({ userId: req.user._id })
      .populate('questionIds', 'title difficulty topics slug')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    PracticeSession.countDocuments({ userId: req.user._id }),
  ]);

  res.status(200).json({
    status: 'success',
    data: {
      sessions,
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
 * GET /api/practice/stats
 * Comprehensive user progress analytics
 */
exports.getUserStats = catchAsync(async (req, res, next) => {
  const userId = req.user._id;

  const sessions = await PracticeSession.find({ userId })
    .populate('solutions.problemId', 'difficulty topics')
    .lean();

  let totalAttempts = 0;
  let totalSolved = 0;
  let totalTimeSeconds = 0;

  const diffStats = {
    Easy: { total: 0, passed: 0 },
    Medium: { total: 0, passed: 0 },
    Hard: { total: 0, passed: 0 },
  };

  const topicStats = {};

  for (const sess of sessions) {
    totalTimeSeconds += sess.elapsedSeconds || 0;
    for (const sol of sess.solutions || []) {
      if (sol.status !== 'unattempted') totalAttempts++;
      if (sol.status === 'passed') totalSolved++;

      const prob = sol.problemId;
      if (prob) {
        if (diffStats[prob.difficulty]) {
          diffStats[prob.difficulty].total++;
          if (sol.status === 'passed') diffStats[prob.difficulty].passed++;
        }

        for (const t of prob.topics || []) {
          if (!topicStats[t]) topicStats[t] = { total: 0, passed: 0 };
          topicStats[t].total++;
          if (sol.status === 'passed') topicStats[t].passed++;
        }
      }
    }
  }

  const overallAccuracy = totalAttempts > 0 ? Math.round((totalSolved / totalAttempts) * 100) : 0;
  const avgSolveTimeSeconds = totalSolved > 0 ? Math.round(totalTimeSeconds / totalSolved) : 0;

  const topicBreakdown = Object.entries(topicStats).map(([topic, stat]) => {
    const acc = stat.total > 0 ? Math.round((stat.passed / stat.total) * 100) : 0;
    return {
      topic,
      total: stat.total,
      passed: stat.passed,
      accuracy: acc,
      needsPractice: stat.total >= 2 && acc < 60,
    };
  });

  topicBreakdown.sort((a, b) => b.total - a.total);

  res.status(200).json({
    status: 'success',
    data: {
      totalSolved,
      totalAttempts,
      overallAccuracy,
      avgSolveTimeSeconds,
      diffStats: {
        easyAccuracy: diffStats.Easy.total > 0 ? Math.round((diffStats.Easy.passed / diffStats.Easy.total) * 100) : 0,
        mediumAccuracy: diffStats.Medium.total > 0 ? Math.round((diffStats.Medium.passed / diffStats.Medium.total) * 100) : 0,
        hardAccuracy: diffStats.Hard.total > 0 ? Math.round((diffStats.Hard.passed / diffStats.Hard.total) * 100) : 0,
        easySolved: diffStats.Easy.passed,
        mediumSolved: diffStats.Medium.passed,
        hardSolved: diffStats.Hard.passed,
      },
      topicBreakdown,
      weakTopics: topicBreakdown.filter(t => t.needsPractice).map(t => t.topic),
    },
  });
});

/**
 * GET /api/practice/daily-challenge
 */
exports.getDailyChallenge = catchAsync(async (req, res, next) => {
  const dailyProblem = await practiceService.getDailyProblemForDate();

  if (!dailyProblem) {
    return next(new AppError('Daily challenge unavailable', 404));
  }

  // Check if current user already solved today's problem
  let isCompleted = false;
  if (req.user) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const completed = await PracticeSession.findOne({
      userId: req.user._id,
      mode: 'daily_challenge',
      createdAt: { $gte: today },
      'solutions.problemId': dailyProblem._id,
      'solutions.status': 'passed',
    });

    isCompleted = !!completed;
  }

  res.status(200).json({
    status: 'success',
    data: {
      problem: {
        _id: dailyProblem._id,
        title: dailyProblem.title,
        slug: dailyProblem.slug,
        difficulty: dailyProblem.difficulty,
        topics: dailyProblem.topics,
        description: dailyProblem.description,
        constraints: dailyProblem.constraints,
        examples: dailyProblem.examples,
        starterCode: dailyProblem.starterCode,
      },
      isCompleted,
      date: new Date().toISOString().slice(0, 10),
    },
  });
});
