const mongoose = require('mongoose');

const exampleSchema = new mongoose.Schema(
  {
    input: { type: String, required: true },
    output: { type: String, required: true },
    explanation: { type: String, default: '' },
  },
  { _id: false }
);

const testCaseSchema = new mongoose.Schema(
  {
    id: { type: Number, required: true },
    input: { type: mongoose.Schema.Types.Mixed, required: true },
    expected: { type: mongoose.Schema.Types.Mixed, required: true },
    explanation: { type: String, default: '' },
  },
  { _id: false }
);

const problemSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Problem title is required'],
      trim: true,
    },
    slug: {
      type: String,
      required: [true, 'Problem slug is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Problem description is required'],
    },
    difficulty: {
      type: String,
      enum: ['Easy', 'Medium', 'Hard'],
      required: [true, 'Difficulty is required'],
    },
    topics: {
      type: [String],
      required: true,
      validate: [v => Array.isArray(v) && v.length > 0, 'At least one topic required'],
    },
    tags: {
      type: [String],
      default: [],
    },
    constraints: {
      type: [String],
      default: [],
    },
    examples: {
      type: [exampleSchema],
      default: [],
    },
    starterCode: {
      javascript: { type: String, default: '' },
      python:     { type: String, default: '' },
      cpp:        { type: String, default: '' },
      c:          { type: String, default: '' },
      java:       { type: String, default: '' },
    },
    functionSignature: {
      type: mongoose.Schema.Types.Mixed,
      default: '',
    },
    testCases: {
      type: [testCaseSchema],
      default: [],
    },
    hiddenTestCases: {
      type: [testCaseSchema],
      select: false, // Protected: hidden from regular API queries
      default: [],
    },
    explanation: {
      type: String,
      default: '',
    },
    hints: {
      type: [String],
      default: [],
    },
    timeLimit: {
      type: Number,
      default: 2000, // in ms
    },
    memoryLimit: {
      type: Number,
      default: 256, // in MB
    },
    companies: {
      type: [String],
      default: [],
    },
    popularity: {
      type: Number,
      default: 50,
    },
    acceptanceRate: {
      type: Number,
      default: 65,
    },
    totalSubmissions: {
      type: Number,
      default: 0,
    },
    totalAccepted: {
      type: Number,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// High-performance search & filter indexes
problemSchema.index({ difficulty: 1, popularity: -1 });
problemSchema.index({ topics: 1, difficulty: 1 });
problemSchema.index({ tags: 1 });
problemSchema.index({ title: 'text', description: 'text', tags: 'text' });

const Problem = mongoose.model('Problem', problemSchema);

module.exports = Problem;
