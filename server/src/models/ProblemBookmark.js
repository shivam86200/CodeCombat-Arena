const mongoose = require('mongoose');

const problemBookmarkSchema = new mongoose.Schema(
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
      required: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate bookmarks
problemBookmarkSchema.index({ userId: 1, problemId: 1 }, { unique: true });

const ProblemBookmark = mongoose.model('ProblemBookmark', problemBookmarkSchema);

module.exports = ProblemBookmark;
