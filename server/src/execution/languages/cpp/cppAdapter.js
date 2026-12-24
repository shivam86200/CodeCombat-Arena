/**
 * cppAdapter.js
 * C++ Language Adapter (GCC / G++ with C++17 standard)
 */

const path = require('path');
const fs = require('fs');
const { runSandboxedProcess } = require('../../sandbox/sandboxRunner');
const { buildCppHarness } = require('../../../services/judgeHarness');
const { VERDICTS } = require('../../verdict/verdictEngine');

const cppAdapter = {
  name: 'C++',
  key: 'cpp',
  version: 'C++17 (GCC)',
  fileExtension: '.cpp',
  requiresCompilation: true,

  prepareSource(userCode, testCase, problem, sandboxDir) {
    const sourcePath = path.join(sandboxDir, `solution_${testCase.id || 'case'}.cpp`);
    const executablePath = path.join(sandboxDir, `solution_${testCase.id || 'case'}.exe`);
    const codeWithHarness = buildCppHarness(userCode, testCase, problem);
    fs.writeFileSync(sourcePath, codeWithHarness);
    return { sourcePath, executablePath };
  },

  async compile(sourcePath, executablePath, sandboxDir) {
    const res = await runSandboxedProcess(
      'g++',
      ['-O2', '-std=c++17', sourcePath, '-o', executablePath],
      { cwd: sandboxDir },
      6000
    );

    if (!res.success) {
      return {
        success: false,
        status: VERDICTS.COMPILATION_ERROR,
        error: this.parseCompilerError(res.stderr || res.error),
        duration: res.duration
      };
    }
    return { success: true, duration: res.duration };
  },

  async execute(executablePath, sandboxDir, timeoutMs = 3500) {
    return await runSandboxedProcess(executablePath, [], { cwd: sandboxDir }, timeoutMs);
  },

  parseCompilerError(stderr) {
    if (!stderr) return 'C++ compilation failed.';
    const lines = stderr.split('\n');
    const filtered = lines.filter(l => !l.includes('__JudgeJSON') && !l.includes('ios_base::sync_with_stdio'));
    return filtered.join('\n').trim();
  }
};

module.exports = cppAdapter;
