/**
 * verdictEngine.js
 * Standardized verdicts and evaluation verdict builder for the judge engine.
 */

const VERDICTS = {
  ACCEPTED: 'ACCEPTED',
  WRONG_ANSWER: 'WRONG_ANSWER',
  COMPILATION_ERROR: 'COMPILATION_ERROR',
  RUNTIME_ERROR: 'RUNTIME_ERROR',
  TIME_LIMIT_EXCEEDED: 'TIME_LIMIT_EXCEEDED',
  MEMORY_LIMIT_EXCEEDED: 'MEMORY_LIMIT_EXCEEDED',
  OUTPUT_LIMIT_EXCEEDED: 'OUTPUT_LIMIT_EXCEEDED',
  INTERNAL_JUDGE_ERROR: 'INTERNAL_JUDGE_ERROR'
};

const STAGES = {
  QUEUED: 'QUEUED',
  COMPILING: 'COMPILING',
  RUNNING: 'RUNNING',
  JUDGING: 'JUDGING',
  COMPLETED: 'COMPLETED'
};

function createVerdictSummary({ results = [], totalCases = 0, avgDuration = 0, maxMemory = 0, compilerError = null }) {
  const passed = results.filter(r => r.passed).length;
  const total = totalCases || results.length;
  const score = total > 0 ? Math.round((passed / total) * 100) : 0;

  let status = VERDICTS.ACCEPTED;
  if (compilerError || results.some(r => r.status === VERDICTS.COMPILATION_ERROR || r.status === 'Compilation Error')) {
    status = VERDICTS.COMPILATION_ERROR;
  } else if (results.some(r => r.status === VERDICTS.TIME_LIMIT_EXCEEDED || r.status === 'Time Limit Exceeded')) {
    status = VERDICTS.TIME_LIMIT_EXCEEDED;
  } else if (results.some(r => r.status === VERDICTS.MEMORY_LIMIT_EXCEEDED || r.status === 'Memory Limit Exceeded')) {
    status = VERDICTS.MEMORY_LIMIT_EXCEEDED;
  } else if (results.some(r => r.status === VERDICTS.RUNTIME_ERROR || r.status === 'Runtime Error')) {
    status = VERDICTS.RUNTIME_ERROR;
  } else if (passed !== total) {
    status = VERDICTS.WRONG_ANSWER;
  }

  const firstError = compilerError || results.find(r => !r.passed)?.error || null;

  return {
    status,
    passed,
    total,
    score,
    executionTimeMs: avgDuration,
    memoryUsedMb: maxMemory,
    error: firstError,
    results
  };
}

module.exports = {
  VERDICTS,
  STAGES,
  createVerdictSummary
};
