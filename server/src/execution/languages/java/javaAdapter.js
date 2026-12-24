/**
 * javaAdapter.js
 * Java Language Adapter (JDK javac / java)
 */

const path = require('path');
const fs = require('fs');
const { runSandboxedProcess } = require('../../sandbox/sandboxRunner');
const { buildJavaHarness } = require('../../../services/judgeHarness');
const { VERDICTS } = require('../../verdict/verdictEngine');

const javaAdapter = {
  name: 'Java',
  key: 'java',
  version: 'JDK 17+',
  fileExtension: '.java',
  requiresCompilation: true,

  prepareSource(userCode, testCase, problem, sandboxDir) {
    const sourcePath = path.join(sandboxDir, 'Main.java');
    const codeWithHarness = buildJavaHarness(userCode, testCase, problem);
    fs.writeFileSync(sourcePath, codeWithHarness);
    return { sourcePath, executablePath: 'Main' };
  },

  async compile(sourcePath, executablePath, sandboxDir) {
    const res = await runSandboxedProcess(
      'javac',
      [sourcePath],
      { cwd: sandboxDir },
      6000
    );

    if (!res.success) {
      return {
        success: false,
        status: VERDICTS.COMPILATION_ERROR,
        error: (res.stderr || res.error || '').trim(),
        duration: res.duration
      };
    }
    return { success: true, duration: res.duration };
  },

  async execute(executablePath, sandboxDir, timeoutMs = 3500) {
    return await runSandboxedProcess(
      'java',
      ['-cp', sandboxDir, 'Main'],
      { cwd: sandboxDir },
      timeoutMs
    );
  }
};

module.exports = javaAdapter;
