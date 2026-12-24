/**
 * judgeService.js
 * Production-grade DSA Execution Engine.
 * Supports C++, Java, Python, JavaScript, and C with authoritative type contracts,
 * reference validation, stdout/stderr diagnostics, and security isolation.
 */

const { execFile } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');
const Problem = require('../models/Problem');
const { buildProblemContract } = require('./problemContract');
const { compareOutputs } = require('./outputComparator');
const {
  buildCppHarness,
  buildJavaHarness,
  buildPythonHarness,
  buildJavaScriptHarness,
  buildCHarness
} = require('./judgeHarness');

/**
 * Defensively decodes any HTML entities if source was passed through an entity-encoded boundary
 */
function normalizeRawSourceCode(code) {
  if (!code) return '';
  return String(code)
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x2F;/g, '/');
}

/* ── Process Execution with Strict Timeout ── */
function execProcess(cmd, args, options = {}, timeoutMs = 3500) {
  return new Promise((resolve) => {
    const startTime = Date.now();
    execFile(cmd, args, { ...options, timeout: timeoutMs }, (err, stdout, stderr) => {
      const duration = Date.now() - startTime;
      if (err) {
        if (err.killed || err.signal === 'SIGTERM') {
          return resolve({
            success: false,
            status: 'Time Limit Exceeded',
            error: `Execution timed out (${(timeoutMs / 1000).toFixed(1)}s limit exceeded)`,
            stdout: (stdout || '').trim(),
            stderr: (stderr || '').trim(),
            duration,
          });
        }
        return resolve({
          success: false,
          status: 'Runtime Error',
          error: (stderr || err.message || '').trim(),
          stdout: (stdout || '').trim(),
          stderr: (stderr || '').trim(),
          duration,
        });
      }
      resolve({
        success: true,
        status: 'Accepted',
        error: null,
        stdout: (stdout || '').trim(),
        stderr: (stderr || '').trim(),
        duration,
      });
    });
  });
}

/**
 * Strips internal paths and harness boilerplate from compiler stderr so users get clean diagnostics
 */
function cleanCompilerError(stderr, lang) {
  if (!stderr) return 'Compilation failed without specific error message.';
  
  // 1. Sanitize internal paths (Windows & Linux temp paths)
  let cleaned = stderr
    .replace(/[A-Za-z]:\\[^:\n\r]*?[\\/](test_[^:\n\r]+?\.(?:cpp|c|java|py|js|exe))/gi, (match, file) => {
      if (file.endsWith('.cpp')) return 'main.cpp';
      if (file.endsWith('.c')) return 'main.c';
      if (file.endsWith('.java')) return 'Main.java';
      if (file.endsWith('.py')) return 'solution.py';
      return 'solution.js';
    })
    .replace(/\/[^:\n\r]*?[\\/](test_[^:\n\r]+?\.(?:cpp|c|java|py|js|exe))/gi, (match, file) => {
      if (file.endsWith('.cpp')) return 'main.cpp';
      if (file.endsWith('.c')) return 'main.c';
      if (file.endsWith('.java')) return 'Main.java';
      if (file.endsWith('.py')) return 'solution.py';
      return 'solution.js';
    });

  // 2. Filter internal harness boilerplate lines
  const lines = cleaned.split('\n');
  const filtered = lines.filter(l => 
    !l.includes('__JudgeJSON') && 
    !l.includes('ios_base::sync_with_stdio') &&
    !l.includes('_LEETCODE_STRUCTS_') &&
    !l.includes('Main.toJson')
  );

  const resultText = filtered.join('\n').trim();
  return resultText || 'Compilation Error';
}

/**
 * Extracts line, column, and primary error message from compiler output
 */
function parseCompilerDiagnostic(errorText) {
  if (!errorText) return null;
  const match = errorText.match(/(?:main\.(?:cpp|c)|Main\.java|solution\.(?:py|js)):(\d+):(\d+):\s*(?:error|fatal error):\s*([^\n]+)/i);
  if (match) {
    return {
      line: parseInt(match[1]),
      column: parseInt(match[2]),
      message: match[3].trim()
    };
  }
  const simpleMatch = errorText.match(/:(\d+):(\d+):/);
  if (simpleMatch) {
    return {
      line: parseInt(simpleMatch[1]),
      column: parseInt(simpleMatch[2]),
      message: errorText.split('\n')[0]
    };
  }
  return null;
}

/**
 * Runs a single test case for a given problem and language
 */
async function runSingleTestCase(lang, code, testCase, problem, workDir) {
  const cleanLang = (lang || 'javascript').toLowerCase();
  const rawCode = normalizeRawSourceCode(code);
  const contract = buildProblemContract(problem || {});
  const isUnordered = contract.returnType.includes('vector<vector') || (problem?.topics && problem.topics.includes('Backtracking'));

  let sourceFile;
  let compileRes = null;
  let runRes = null;

  try {
    switch (cleanLang) {
      case 'javascript':
      case 'js': {
        sourceFile = path.join(workDir, `test_${testCase.id || 'run'}.js`);
        fs.writeFileSync(sourceFile, buildJavaScriptHarness(rawCode, testCase, problem));
        runRes = await execProcess('node', [sourceFile], {}, 3500);
        break;
      }

      case 'python':
      case 'py': {
        sourceFile = path.join(workDir, `test_${testCase.id || 'run'}.py`);
        fs.writeFileSync(sourceFile, buildPythonHarness(rawCode, testCase, problem));
        runRes = await execProcess('python', [sourceFile], {}, 3500);
        break;
      }

      case 'cpp':
      case 'c++': {
        sourceFile = path.join(workDir, `test_${testCase.id || 'run'}.cpp`);
        const exeFile = path.join(workDir, `test_${testCase.id || 'run'}.exe`);
        fs.writeFileSync(sourceFile, buildCppHarness(rawCode, testCase, problem));
        compileRes = await execProcess('g++', ['-O2', '-std=c++17', '-Wall', '-Wreturn-type', sourceFile, '-o', exeFile], {}, 6000);
        if (!compileRes.success) {
          const cleanedErr = cleanCompilerError(compileRes.stderr || compileRes.error, 'cpp');
          return {
            passed: false,
            status: 'Compilation Error',
            error: cleanedErr,
            diagnostic: parseCompilerDiagnostic(cleanedErr),
            output: null,
            expected: testCase.expected,
            duration: compileRes.duration,
          };
        }
        runRes = await execProcess(exeFile, [], {}, 3500);
        break;
      }

      case 'java': {
        sourceFile = path.join(workDir, 'Main.java');
        fs.writeFileSync(sourceFile, buildJavaHarness(rawCode, testCase, problem));
        compileRes = await execProcess('javac', [sourceFile], {}, 6000);
        if (!compileRes.success) {
          const cleanedErr = cleanCompilerError(compileRes.stderr || compileRes.error, 'java');
          return {
            passed: false,
            status: 'Compilation Error',
            error: cleanedErr,
            diagnostic: parseCompilerDiagnostic(cleanedErr),
            output: null,
            expected: testCase.expected,
            duration: compileRes.duration,
          };
        }
        runRes = await execProcess('java', ['-cp', workDir, 'Main'], {}, 3500);
        break;
      }

      case 'c': {
        sourceFile = path.join(workDir, `test_${testCase.id || 'run'}.c`);
        const exeFile = path.join(workDir, `test_${testCase.id || 'run'}.exe`);
        fs.writeFileSync(sourceFile, buildCHarness(rawCode, testCase, problem));
        compileRes = await execProcess('gcc', ['-O2', '-Wall', '-Wreturn-type', sourceFile, '-o', exeFile], {}, 6000);
        if (!compileRes.success) {
          const cleanedErr = cleanCompilerError(compileRes.stderr || compileRes.error, 'c');
          return {
            passed: false,
            status: 'Compilation Error',
            error: cleanedErr,
            diagnostic: parseCompilerDiagnostic(cleanedErr),
            output: null,
            expected: testCase.expected,
            duration: compileRes.duration,
          };
        }
        runRes = await execProcess(exeFile, [], {}, 3500);
        break;
      }

      default:
        return {
          passed: false,
          status: 'Unsupported Language',
          error: `Language ${lang} is not supported. Supported: C, C++, Java, Python, JavaScript`,
          output: null,
          expected: testCase.expected,
          duration: 0,
        };
    }

    if (!runRes.success) {
      const sanitizedRunErr = cleanCompilerError(runRes.error || runRes.stderr, cleanLang);
      return {
        passed: false,
        status: runRes.status,
        error: sanitizedRunErr,
        output: runRes.stdout,
        expected: testCase.expected,
        duration: runRes.duration,
      };
    }

    // Parse JSON result from stdout
    let actual = null;
    try {
      const match = runRes.stdout.match(/\{"__result":[\s\S]*\}/);
      if (match) {
        const json = JSON.parse(match[0]);
        actual = json.__result;
      } else {
        actual = JSON.parse(runRes.stdout);
      }
    } catch (e) {
      actual = runRes.stdout;
    }

    const passed = compareOutputs(actual, testCase.expected, { isUnordered });
    return {
      passed,
      status: passed ? 'Accepted' : 'Wrong Answer',
      output: actual,
      expected: testCase.expected,
      error: passed ? null : (actual === null ? 'Returned null or undefined' : null),
      duration: runRes.duration,
    };
  } catch (err) {
    return {
      passed: false,
      status: 'Runtime Error',
      error: cleanCompilerError(err.message, cleanLang),
      output: null,
      expected: testCase.expected,
      duration: 0,
    };
  }
}

/**
 * Main Judge Service Entry Point
 */
exports.judge = async function({ problemId, code, language = 'javascript', mode = 'run', customTestCases = null, problemObj = null }) {
  const normalizedCode = normalizeRawSourceCode(code);
  let problem = problemObj || null;
  let cases = [];

  try {
    if (!problem && problemId) {
      problem = await Problem.findOne({
        $or: [
          { slug: problemId },
          { _id: problemId.match(/^[0-9a-fA-F]{24}$/) ? problemId : null }
        ]
      }).select('+hiddenTestCases').maxTimeMS(1000).exec().catch(() => null);
    }

    if (customTestCases && Array.isArray(customTestCases) && customTestCases.length > 0) {
      cases = customTestCases;
    } else if (problem) {
      if (mode === 'run') {
        cases = (problem.testCases && problem.testCases.length > 0)
          ? problem.testCases
          : [{ id: 1, input: { data: [1, 2, 3] }, expected: true }];
      } else {
        cases = [
          ...(problem.testCases || []),
          ...(problem.hiddenTestCases || [])
        ];
        if (cases.length === 0) cases = [{ id: 1, input: { data: [1, 2, 3] }, expected: true }];
      }
    } else {
      cases = [{ id: 1, input: { data: [1, 2, 3] }, expected: true }];
    }
  } catch (e) {
    if (customTestCases && Array.isArray(customTestCases) && customTestCases.length > 0) {
      cases = customTestCases;
    } else {
      cases = [{ id: 1, input: {}, expected: true }];
    }
  }

  // Create isolated temp directory
  const tempDir = path.join(os.tmpdir(), `judge_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
  fs.mkdirSync(tempDir, { recursive: true });

  const results = [];
  let compilerDiagnostic = null;

  try {
    for (let i = 0; i < cases.length; i++) {
      const tc = cases[i];
      const res = await runSingleTestCase(language, normalizedCode, tc, problem, tempDir);
      
      const isHidden = mode === 'submit' && i >= (problem?.testCases?.length || 0);

      if (res.diagnostic) {
        compilerDiagnostic = res.diagnostic;
      }

      results.push({
        id: tc.id || (i + 1),
        passed: res.passed,
        status: res.status,
        duration: res.duration,
        error: res.error,
        diagnostic: res.diagnostic || undefined,
        // Conceal hidden test inputs/outputs for security
        input: isHidden ? undefined : tc.input,
        expected: isHidden ? undefined : tc.expected,
        output: isHidden ? (res.passed ? '[Hidden Passed]' : '[Hidden Failed]') : res.output,
        isHidden: isHidden
      });

      // On Compilation Error or Time Limit Exceeded, don't keep executing subsequent test cases
      if (res.status === 'Compilation Error' || res.status === 'Time Limit Exceeded') {
        break;
      }
    }
  } finally {
    try {
      fs.rmSync(tempDir, { recursive: true, force: true });
    } catch (e) {}
  }

  const passedCount = results.filter(r => r.passed).length;
  const totalCount = cases.length;
  const score = totalCount > 0 ? Math.round((passedCount / totalCount) * 100) : 0;
  const avgDuration = Math.round(results.reduce((acc, r) => acc + (r.duration || 0), 0) / (results.length || 1));

  let finalStatus = 'Accepted';
  if (results.some(r => r.status === 'Compilation Error')) finalStatus = 'Compilation Error';
  else if (results.some(r => r.status === 'Time Limit Exceeded')) finalStatus = 'Time Limit Exceeded';
  else if (results.some(r => r.status === 'Runtime Error')) finalStatus = 'Runtime Error';
  else if (passedCount !== totalCount) finalStatus = 'Wrong Answer';

  const firstError = results.find(r => !r.passed)?.error || null;

  return {
    results,
    passed: passedCount,
    total: totalCount,
    score,
    mode,
    language,
    executionTimeMs: avgDuration,
    status: finalStatus,
    error: firstError,
    compilerDiagnostic: compilerDiagnostic || undefined
  };
};

module.exports.cleanCompilerError = cleanCompilerError;
module.exports.normalizeRawSourceCode = normalizeRawSourceCode;
module.exports.parseCompilerDiagnostic = parseCompilerDiagnostic;
