const mongoose = require('mongoose');

const solutionSchema = new mongoose.Schema(
  {
    problemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Problem',
      required: true,
    },
    code: {
      type: String,
      default: '',
    },
    language: {
      type: String,
      default: 'javascript',
    },
    status: {
      type: String,
      enum: ['unattempted', 'attempted', 'passed', 'failed'],
      default: 'unattempted',
    },
    score: {
      type: Number,
      default: 0,
    },
    passedCount: {
      type: Number,
      default: 0,
    },
    totalCount: {
      type: Number,
      default: 0,
    },
    timeTakenSeconds: {
      type: Number,
      default: 0,
    },
    lastSubmittedAt: {
      type: Date,
      default: null,
    },
    errorMessage: {
      type: String,
      default: null,
    },
  },
  { _id: false }
);

const practiceSessionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    mode: {
      type: String,
      enum: [
        'quick',
        'standard',
        'marathon',
        'topic_mastery',
        'weak_area',
        'random',
        'ai_smart',
        'custom',
        'daily_challenge',
      ],
      default: 'standard',
    },
    selectedTopics: {
      type: [String],
      default: [],
    },
    difficulty: {
      type: [String],
      default: ['Medium'],
    },
    questionIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Problem',
      },
    ],
    currentQuestionIndex: {
      type: Number,
      default: 0,
    },
    totalQuestions: {
      type: Number,
      required: true,
    },
    timeLimit: {
      type: Number, // in minutes (0 = no limit)
      default: 0,
    },
    status: {
      type: String,
      enum: ['created', 'in_progress', 'completed', 'abandoned'],
      default: 'in_progress',
      index: true,
    },
    startedAt: {
      type: Date,
      default: Date.now,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    elapsedSeconds: {
      type: Number,
      default: 0,
    },
    solutions: {
      type: [solutionSchema],
      default: [],
    },
    overallScore: {
      type: Number,
      default: 0,
    },
    accuracy: {
      type: Number,
      default: 0, // 0 - 100%
    },
    solvedCount: {
      type: Number,
      default: 0,
    },
    coinsEarned: {
      type: Number,
      default: 0,
    },
    xpEarned: {
      type: Number,
      default: 0,
    },
    aiRecommendation: {
      explanation: { type: String, default: '' },
      strongTopics: { type: [String], default: [] },
      weakTopics: { type: [String], default: [] },
      recommendedTopics: { type: [String], default: [] },
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

practiceSessionSchema.index({ userId: 1, createdAt: -1 });
practiceSessionSchema.index({ userId: 1, status: 1 });

const PracticeSession = mongoose.model('PracticeSession', practiceSessionSchema);

module.exports = PracticeSession;
