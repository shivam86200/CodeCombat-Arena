/**
 * cAdapter.js
 * C Language Adapter (GCC)
 */

const path = require('path');
const fs = require('fs');
const { runSandboxedProcess } = require('../../sandbox/sandboxRunner');
const { buildCHarness } = require('../../../services/judgeHarness');
const { VERDICTS } = require('../../verdict/verdictEngine');

const cAdapter = {
  name: 'C',
  key: 'c',
  version: 'C11 (GCC)',
  fileExtension: '.c',
  requiresCompilation: true,

  prepareSource(userCode, testCase, problem, sandboxDir) {
    const sourcePath = path.join(sandboxDir, `solution_${testCase.id || 'case'}.c`);
    const executablePath = path.join(sandboxDir, `solution_${testCase.id || 'case'}.exe`);
    const codeWithHarness = buildCHarness(userCode, testCase, problem);
    fs.writeFileSync(sourcePath, codeWithHarness);
    return { sourcePath, executablePath };
  },

  async compile(sourcePath, executablePath, sandboxDir) {
    const res = await runSandboxedProcess(
      'gcc',
      ['-O2', sourcePath, '-o', executablePath],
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
    return await runSandboxedProcess(executablePath, [], { cwd: sandboxDir }, timeoutMs);
  }
};

module.exports = cAdapter;
