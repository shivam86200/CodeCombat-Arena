/**
 * sandboxRunner.js
 * Sandboxed child process execution engine with environment sanitization,
 * strict timeout limits, output caps, and workspace isolation.
 */

const { execFile } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { VERDICTS } = require('../verdict/verdictEngine');

// Clean environment variables: Strip database URIs, JWT secrets, Firebase keys, API keys
function getSanitizedEnv() {
  const safeEnv = {
    PATH: process.env.PATH || '',
    TEMP: process.env.TEMP || os.tmpdir(),
    TMP: process.env.TMP || os.tmpdir(),
    NODE_ENV: 'production',
    LANG: 'en_US.UTF-8'
  };
  return safeEnv;
}

/**
 * Creates an ephemeral, isolated workspace directory
 */
function createSandbox() {
  const dirName = `cc_box_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const dirPath = path.join(os.tmpdir(), dirName);
  fs.mkdirSync(dirPath, { recursive: true });
  return dirPath;
}

/**
 * Safely removes the sandbox workspace directory
 */
function destroySandbox(sandboxPath) {
  if (!sandboxPath || !fs.existsSync(sandboxPath)) return;
  try {
    fs.rmSync(sandboxPath, { recursive: true, force: true });
  } catch (e) {}
}

/**
 * Executes a sandboxed command with resource limits
 */
function runSandboxedProcess(cmd, args, options = {}, timeoutMs = 3500, maxOutputBytes = 256 * 1024) {
  return new Promise((resolve) => {
    const startTime = Date.now();
    const env = options.env || getSanitizedEnv();

    const child = execFile(
      cmd,
      args,
      {
        cwd: options.cwd || os.tmpdir(),
        env,
        timeout: timeoutMs,
        maxBuffer: maxOutputBytes,
        windowsHide: true,
        ...options
      },
      (err, stdout, stderr) => {
        const duration = Date.now() - startTime;
        const cleanStdout = (stdout || '').trim();
        const cleanStderr = (stderr || '').trim();

        if (err) {
          if (err.killed || err.signal === 'SIGTERM') {
            return resolve({
              success: false,
              status: VERDICTS.TIME_LIMIT_EXCEEDED,
              error: `Time Limit Exceeded (${(timeoutMs / 1000).toFixed(1)}s limit exceeded)`,
              stdout: cleanStdout,
              stderr: cleanStderr,
              duration
            });
          }
          if (err.code === 'ERR_CHILD_PROCESS_STDIO_MAXBUFFER') {
            return resolve({
              success: false,
              status: VERDICTS.OUTPUT_LIMIT_EXCEEDED,
              error: 'Output Limit Exceeded (Too much output produced)',
              stdout: cleanStdout,
              stderr: cleanStderr,
              duration
            });
          }
          return resolve({
            success: false,
            status: VERDICTS.RUNTIME_ERROR,
            error: cleanStderr || err.message || 'Process terminated with non-zero exit code.',
            stdout: cleanStdout,
            stderr: cleanStderr,
            duration
          });
        }

        resolve({
          success: true,
          status: VERDICTS.ACCEPTED,
          error: null,
          stdout: cleanStdout,
          stderr: cleanStderr,
          duration
        });
      }
    );
  });
}

module.exports = {
  createSandbox,
  destroySandbox,
  runSandboxedProcess,
  getSanitizedEnv
};
