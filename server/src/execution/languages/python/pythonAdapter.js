/**
 * pythonAdapter.js
 * Python Language Adapter (Python 3)
 */

const path = require('path');
const fs = require('fs');
const { runSandboxedProcess } = require('../../sandbox/sandboxRunner');
const { buildPythonHarness } = require('../../../services/judgeHarness');

const pythonAdapter = {
  name: 'Python',
  key: 'python',
  version: 'Python 3',
  fileExtension: '.py',
  requiresCompilation: false,

  prepareSource(userCode, testCase, problem, sandboxDir) {
    const sourcePath = path.join(sandboxDir, `solution_${testCase.id || 'case'}.py`);
    const codeWithHarness = buildPythonHarness(userCode, testCase, problem);
    fs.writeFileSync(sourcePath, codeWithHarness);
    return { sourcePath, executablePath: sourcePath };
  },

  async compile() {
    return { success: true, duration: 0 };
  },

  async execute(sourcePath, sandboxDir, timeoutMs = 3500) {
    return await runSandboxedProcess(
      'python',
      [sourcePath],
      { cwd: sandboxDir },
      timeoutMs
    );
  }
};

module.exports = pythonAdapter;
