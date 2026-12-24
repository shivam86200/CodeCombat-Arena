/**
 * submissionQueue.js
 * Asynchronous job queue for judge submissions.
 * Prevents API server overload with concurrency control, job status tracking,
 * and real-time event broadcasting via Socket.IO.
 */

const EventEmitter = require('events');
const { STAGES } = require('../verdict/verdictEngine');

class SubmissionQueue extends EventEmitter {
  constructor(concurrency = 4) {
    super();
    this.concurrency = concurrency;
    this.activeJobs = 0;
    this.queue = [];
    this.jobs = new Map(); // jobId -> job details
  }

  enqueue(jobData) {
    const jobId = `job_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const job = {
      id: jobId,
      ...jobData,
      stage: STAGES.QUEUED,
      createdAt: new Date(),
      result: null,
      error: null
    };

    this.jobs.set(jobId, job);
    this.queue.push(job);
    this.emit('job:enqueued', job);

    this.processNext();
    return job;
  }

  getJob(jobId) {
    return this.jobs.get(jobId) || null;
  }

  updateJobStage(jobId, stage, extra = {}) {
    const job = this.jobs.get(jobId);
    if (job) {
      job.stage = stage;
      Object.assign(job, extra);
      this.emit('job:progress', job);
    }
  }

  completeJob(jobId, result) {
    const job = this.jobs.get(jobId);
    if (job) {
      job.stage = STAGES.COMPLETED;
      job.result = result;
      job.completedAt = new Date();
      this.emit('job:completed', job);
    }
  }

  failJob(jobId, error) {
    const job = this.jobs.get(jobId);
    if (job) {
      job.stage = STAGES.COMPLETED;
      job.error = error;
      job.completedAt = new Date();
      this.emit('job:failed', job);
    }
  }

  async processNext() {
    if (this.activeJobs >= this.concurrency || this.queue.length === 0) {
      return;
    }

    const job = this.queue.shift();
    this.activeJobs++;

    try {
      this.emit('job:start', job);
    } finally {
      this.activeJobs--;
      this.processNext();
    }
  }
}

const globalSubmissionQueue = new SubmissionQueue(4);

module.exports = {
  SubmissionQueue,
  submissionQueue: globalSubmissionQueue
};
