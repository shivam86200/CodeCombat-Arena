const mongoose = require('mongoose');

const problemNoteSchema = new mongoose.Schema(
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
    note: {
      type: String,
      default: '',
      maxlength: 10000,
    },
  },
  {
    timestamps: true,
  }
);

problemNoteSchema.index({ userId: 1, problemId: 1 }, { unique: true });

const ProblemNote = mongoose.model('ProblemNote', problemNoteSchema);

module.exports = ProblemNote;
