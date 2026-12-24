const mongoose = require('mongoose');
const Problem = require('../models/Problem');
const PracticeSession = require('../models/PracticeSession');
const Submission = require('../models/Submission');
const User = require('../models/User');
const aiService = require('./aiService');

/**
 * Calculate recommended auto-time in minutes based on questions and difficulties
 */
function calculateAutoTime(problems) {
  let minutes = 0;
  for (const p of problems) {
    if (p.difficulty === 'Easy') minutes += 5;
    else if (p.difficulty === 'Hard') minutes += 15;
    else minutes += 8; // Medium default
  }
  return Math.max(5, minutes);
}

/**
 * Detect user's weak topics from previous practice sessions and submissions
 */
async function detectUserWeakTopics(userId) {
  const sessions = await PracticeSession.find({ userId, status: 'completed' })
    .populate('solutions.problemId', 'topics difficulty')
    .sort({ createdAt: -1 })
    .limit(20);

  const topicStats = {}; // { [topic]: { total: number, passed: number } }

  for (const sess of sessions) {
    for (const sol of sess.solutions || []) {
      const prob = sol.problemId;
      if (!prob || !prob.topics) continue;
      for (const t of prob.topics) {
        if (!topicStats[t]) topicStats[t] = { total: 0, passed: 0 };
        topicStats[t].total += 1;
        if (sol.status === 'passed') topicStats[t].passed += 1;
      }
    }
  }

  const weakTopics = [];
  const strongTopics = [];

  for (const [topic, stat] of Object.entries(topicStats)) {
    const rate = stat.total > 0 ? (stat.passed / stat.total) * 100 : 0;
    if (stat.total >= 2 && rate < 60) {
      weakTopics.push({ topic, accuracy: Math.round(rate), attempts: stat.total });
    } else if (stat.total >= 2 && rate >= 70) {
      strongTopics.push({ topic, accuracy: Math.round(rate), attempts: stat.total });
    }
  }

  weakTopics.sort((a, b) => a.accuracy - b.accuracy);
  strongTopics.sort((a, b) => b.accuracy - a.accuracy);

  return {
    weakTopics: weakTopics.map(w => w.topic),
    weakTopicDetails: weakTopics,
    strongTopics: strongTopics.map(s => s.topic),
    strongTopicDetails: strongTopics,
    allStats: topicStats,
  };
}

/**
 * Calculate personalized question recommendation score
 */
function computeRecommendationScore(problem, weakTopicsSet, solvedSlugsSet) {
  let score = problem.popularity || 50;

  // Freshness bonus (unsolved)
  if (!solvedSlugsSet.has(problem.slug)) {
    score += 50;
  } else {
    score -= 30; // Deprioritize already solved
  }

  // Weak area boost
  if (problem.topics && problem.topics.some(t => weakTopicsSet.has(t))) {
    score += 40;
  }

  // Acceptance rate sweet spot (40% - 60%)
  if (problem.acceptanceRate >= 40 && problem.acceptanceRate <= 65) {
    score += 15;
  }

  return score;
}

/**
 * Question Selection Engine
 */
async function selectQuestions({
  userId,
  mode = 'standard',
  selectedTopics = [],
  difficulties = ['Easy', 'Medium'],
  count = 5,
  includePreviouslySolved = false,
}) {
  // 1. Gather user's solved question IDs
  const completedSessions = await PracticeSession.find({ userId })
    .select('solutions')
    .lean();

  const solvedProblemIds = new Set();
  const solvedSlugs = new Set();

  for (const s of completedSessions) {
    for (const sol of s.solutions || []) {
      if (sol.status === 'passed' && sol.problemId) {
        solvedProblemIds.add(String(sol.problemId));
      }
    }
  }

  // Also check User submissions
  const userSubmissions = await Submission.find({ userId, resultSummary: /passed|100%|accepted/i })
    .select('matchId')
    .lean();

  // 2. Weak topics detection
  const { weakTopics } = await detectUserWeakTopics(userId);
  const weakTopicsSet = new Set(weakTopics);

  // 3. Build MongoDB query filter
  const query = { isActive: true };

  // Topic filter
  let effectiveTopics = [...selectedTopics];
  if (mode === 'weak_area') {
    effectiveTopics = weakTopics.length > 0 ? weakTopics : ['Arrays', 'Strings', 'Binary Search'];
  }

  if (effectiveTopics.length > 0 && !effectiveTopics.includes('All Topics')) {
    query.topics = { $in: effectiveTopics };
  }

  // Difficulty filter
  if (difficulties && difficulties.length > 0) {
    if (difficulties.includes('Mixed Difficulty') || difficulties.includes('Mixed')) {
      // Mixed allows any difficulty
    } else {
      query.difficulty = { $in: difficulties };
    }
  }

  // Solved filter (prioritize unsolved)
  if (!includePreviouslySolved && solvedProblemIds.size > 0) {
    query._id = { $nin: Array.from(solvedProblemIds).map(id => new mongoose.Types.ObjectId(id)) };
  }

  let candidates = await Problem.find(query)
    .select('_id slug title difficulty topics acceptanceRate popularity')
    .lean();

  // If not enough unsolved candidates, fallback to including solved
  if (candidates.length < count && !includePreviouslySolved) {
    delete query._id;
    candidates = await Problem.find(query)
      .select('_id slug title difficulty topics acceptanceRate popularity')
      .lean();
  }

  // If still fewer, remove topic filter fallback
  if (candidates.length < count && effectiveTopics.length > 0) {
    delete query.topics;
    candidates = await Problem.find(query)
      .select('_id slug title difficulty topics acceptanceRate popularity')
      .lean();
  }

  if (candidates.length === 0) {
    // Ultimate fallback: get any active problems
    candidates = await Problem.find({ isActive: true })
      .select('_id slug title difficulty topics acceptanceRate popularity')
      .limit(count)
      .lean();
  }

  // 4. Score and sort candidates based on practice mode
  if (mode === 'topic_mastery') {
    // Sort progressively: Easy -> Medium -> Hard
    const diffWeight = { Easy: 1, Medium: 2, Hard: 3 };
    candidates.sort((a, b) => {
      const dw = (diffWeight[a.difficulty] || 2) - (diffWeight[b.difficulty] || 2);
      if (dw !== 0) return dw;
      return (b.popularity || 0) - (a.popularity || 0);
    });
  } else if (mode === 'random') {
    // Shuffle randomly
    candidates.sort(() => Math.random() - 0.5);
  } else {
    // Personalized scoring
    candidates.forEach(c => {
      c._score = computeRecommendationScore(c, weakTopicsSet, solvedSlugs);
    });
    candidates.sort((a, b) => b._score - a._score);
  }

  // Slice to required count
  const selected = candidates.slice(0, count);

  // Return full problem IDs
  return selected.map(c => c._id);
}

/**
 * AI Smart Practice recommendation generator
 */
async function generateAiPracticeRecommendation(userId) {
  const { weakTopics, strongTopics, weakTopicDetails, strongTopicDetails } = await detectUserWeakTopics(userId);

  // Fallback defaults if new user
  const effectiveWeak = weakTopics.length > 0 ? weakTopics.slice(0, 3) : ['Graphs', 'Dynamic Programming', 'Binary Search'];
  const effectiveStrong = strongTopics.length > 0 ? strongTopics.slice(0, 3) : ['Arrays', 'Strings'];

  let explanation = `Based on your recent attempts, your strong areas are ${effectiveStrong.join(', ')}, while ${effectiveWeak.join(', ')} need targeted practice. We have prepared an AI-balanced set focused on building mastery in your weak areas.`;

  return {
    explanation,
    weakTopics: effectiveWeak,
    strongTopics: effectiveStrong,
    recommendedTopics: effectiveWeak,
    suggestedCount: 5,
    suggestedDifficulties: ['Easy', 'Medium', 'Hard'],
  };
}

/**
 * Get daily challenge problem (deterministic for date)
 */
async function getDailyProblemForDate(dateStr = new Date().toISOString().slice(0, 10)) {
  let hash = 0;
  for (let i = 0; i < dateStr.length; i++) {
    hash = (hash * 31 + dateStr.charCodeAt(i)) % 1000000;
  }

  const total = await Problem.countDocuments({ isActive: true });
  const skip = hash % Math.max(1, total);

  let problem = await Problem.findOne({ isActive: true })
    .skip(skip)
    .lean();

  if (!problem) {
    problem = await Problem.findOne({ isActive: true }).lean();
  }

  return problem;
}

module.exports = {
  calculateAutoTime,
  detectUserWeakTopics,
  computeRecommendationScore,
  selectQuestions,
  generateAiPracticeRecommendation,
  getDailyProblemForDate,
};
