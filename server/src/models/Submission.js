const mongoose = require('mongoose');

const submissionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    problemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Problem',
      index: true,
    },
    matchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Match',
      index: true,
    },
    tournamentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tournament',
      index: true,
    },
    jobId: {
      type: String,
      index: true,
    },
    code: {
      type: String,
      required: true,
    },
    language: {
      type: String,
      required: true,
      default: 'javascript',
    },
    status: {
      type: String,
      default: 'Pending',
    },
    passedTests: {
      type: Number,
      default: 0,
    },
    totalTests: {
      type: Number,
      default: 0,
    },
    score: {
      type: Number,
      default: 0,
    },
    executionTimeMs: {
      type: Number,
      default: 0,
    },
    memoryUsedMb: {
      type: Number,
      default: 0,
    },
    compilerOutput: {
      type: String,
      default: null,
    },
    runtimeOutput: {
      type: String,
      default: null,
    },
    resultSummary: {
      type: String,
      default: 'Pending',
    },
    results: [
      {
        type: mongoose.Schema.Types.Mixed,
      },
    ],
    sourceHash: {
      type: String,
      default: null,
    },
    createdAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Compound indexing for efficient query lookups
submissionSchema.index({ userId: 1, problemId: 1, createdAt: -1 });
submissionSchema.index({ matchId: 1, userId: 1 });

const Submission = mongoose.model('Submission', submissionSchema);

module.exports = Submission;
