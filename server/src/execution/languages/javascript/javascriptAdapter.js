/**
 * javascriptAdapter.js
 * JavaScript Language Adapter (Node.js)
 */

const path = require('path');
const fs = require('fs');
const { runSandboxedProcess } = require('../../sandbox/sandboxRunner');
const { buildJavaScriptHarness } = require('../../../services/judgeHarness');

const javascriptAdapter = {
  name: 'JavaScript',
  key: 'javascript',
  version: 'Node.js 18+',
  fileExtension: '.js',
  requiresCompilation: false,

  prepareSource(userCode, testCase, problem, sandboxDir) {
    const sourcePath = path.join(sandboxDir, `solution_${testCase.id || 'case'}.js`);
    const codeWithHarness = buildJavaScriptHarness(userCode, testCase, problem);
    fs.writeFileSync(sourcePath, codeWithHarness);
    return { sourcePath, executablePath: sourcePath };
  },

  async compile() {
    return { success: true, duration: 0 };
  },

  async execute(sourcePath, sandboxDir, timeoutMs = 3500) {
    return await runSandboxedProcess(
      'node',
      [sourcePath],
      { cwd: sandboxDir },
      timeoutMs
    );
  }
};

module.exports = javascriptAdapter;
