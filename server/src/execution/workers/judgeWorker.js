/**
 * judgeWorker.js
 * Production-quality judge worker processing submission jobs from submissionQueue.
 * Coordinates execution, handles database persistence, and broadcasts real-time
 * lifecycle stages (QUEUED -> COMPILING -> RUNNING -> JUDGING -> COMPLETED) via Socket.IO.
 */

const { submissionQueue } = require('../queue/submissionQueue');
const { STAGES, VERDICTS, createVerdictSummary } = require('../verdict/verdictEngine');
const judgeService = require('../../services/judgeService');
const Submission = require('../../models/Submission');
const User = require('../../models/User');

let socketIoInstance = null;

function setIo(io) {
  socketIoInstance = io;
}

function broadcastStage(job, stage, extra = {}) {
  submissionQueue.updateJobStage(job.id, stage, extra);
  if (socketIoInstance) {
    const payload = {
      jobId: job.id,
      submissionId: job.submissionId || null,
      problemId: job.problemId,
      stage,
      ...extra
    };
    if (job.userId) {
      socketIoInstance.to(`user_${job.userId}`).emit('submission:stage', payload);
    }
    if (job.matchId) {
      socketIoInstance.to(`match_${job.matchId}`).emit('match:submission_stage', payload);
    }
    socketIoInstance.emit(`job:${job.id}:stage`, payload);
  }
}

async function processJob(job) {
  try {
    broadcastStage(job, STAGES.COMPILING);

    const judgeResult = await judgeService.judge({
      problemId: job.problemId,
      code: job.code,
      language: job.language,
      mode: job.mode || 'submit',
      customTestCases: job.customTestCases
    });

    broadcastStage(job, STAGES.JUDGING, {
      passed: judgeResult.passed,
      total: judgeResult.total
    });

    const verdictSummary = createVerdictSummary({
      results: judgeResult.results,
      totalCases: judgeResult.total,
      avgDuration: judgeResult.executionTimeMs,
      maxMemory: 18,
      compilerError: judgeResult.status === 'Compilation Error' ? judgeResult.error : null
    });

    // Merge status and execution metadata
    verdictSummary.status = judgeResult.status;
    verdictSummary.error = judgeResult.error;

    // Update persistent Submission in MongoDB if registered
    if (job.submissionId) {
      try {
        await Submission.findByIdAndUpdate(job.submissionId, {
          $set: {
            status: verdictSummary.status,
            passedTests: verdictSummary.passed,
            totalTests: verdictSummary.total,
            score: verdictSummary.score,
            executionTimeMs: verdictSummary.executionTimeMs,
            memoryUsedMb: verdictSummary.memoryUsedMb,
            compilerOutput: verdictSummary.compilerError || (verdictSummary.status === 'Compilation Error' ? verdictSummary.error : null),
            runtimeOutput: verdictSummary.status === 'Runtime Error' ? verdictSummary.error : null,
            resultSummary: verdictSummary.status,
            results: verdictSummary.results
          }
        });
      } catch (dbErr) {
        console.error(`[JudgeWorker] Failed to update submission ${job.submissionId}:`, dbErr.message);
      }
    }

    // Award XP/Coins on accepted submission if applicable
    if (verdictSummary.status === 'Accepted' && job.mode === 'submit' && job.userId) {
      try {
        await User.findByIdAndUpdate(job.userId, {
          $inc: { wins: 1, coins: 10 }
        });
      } catch (uErr) {
        console.error(`[JudgeWorker] Failed to update user rewards for ${job.userId}:`, uErr.message);
      }
    }

    submissionQueue.completeJob(job.id, verdictSummary);

    if (socketIoInstance) {
      const completionPayload = {
        jobId: job.id,
        submissionId: job.submissionId || null,
        verdict: verdictSummary
      };
      if (job.userId) {
        socketIoInstance.to(`user_${job.userId}`).emit('submission:completed', completionPayload);
      }
      if (job.matchId) {
        socketIoInstance.to(`match_${job.matchId}`).emit('match:submission_completed', completionPayload);
      }
      socketIoInstance.emit(`job:${job.id}:completed`, completionPayload);
    }

    return verdictSummary;
  } catch (err) {
    console.error(`[JudgeWorker] Internal execution error on job ${job.id}:`, err);
    const internalError = {
      status: VERDICTS.INTERNAL_JUDGE_ERROR,
      error: 'Judge service temporarily unavailable. Your submission was not evaluated.',
      passed: 0,
      total: 0,
      score: 0
    };

    if (job.submissionId) {
      try {
        await Submission.findByIdAndUpdate(job.submissionId, {
          $set: {
            status: VERDICTS.INTERNAL_JUDGE_ERROR,
            resultSummary: 'Internal Judge Error',
            runtimeOutput: internalError.error
          }
        });
      } catch (e) {}
    }

    submissionQueue.failJob(job.id, internalError);
    return internalError;
  }
}

// Attach worker listener to submissionQueue start events
submissionQueue.on('job:start', (job) => {
  processJob(job);
});

module.exports = {
  setIo,
  processJob
};
