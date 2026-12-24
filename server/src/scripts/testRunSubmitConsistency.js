const judgeService = require('../services/judgeService');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const correctTwoSumCpp = `
class Solution {
public:
    vector<int> twoSum(vector<int>& nums, int target) {
        unordered_map<int, int> seen;
        for (int i = 0; i < nums.size(); i++) {
            int comp = target - nums[i];
            if (seen.count(comp)) return {seen[comp], i};
            seen[nums[i]] = i;
        }
        return {};
    }
};
`;

const wrongTwoSumCpp = `
class Solution {
public:
    vector<int> twoSum(vector<int>& nums, int target) {
        return {0, 0};
    }
};
`;

const missingReturnCpp = `
class Solution {
public:
    vector<int> twoSum(vector<int>& nums, int target) {
        // missing return statement
    }
};
`;

const syntaxErrorCpp = `
class Solution {
public:
    vector<int> twoSum(vector<int>& nums, int target) {
        invalid_syntax here
    }
};
`;

const timeoutCpp = `
class Solution {
public:
    vector<int> twoSum(vector<int>& nums, int target) {
        while(true) {}
        return {};
    }
};
`;

async function runTests() {
  console.log('====================================================');
  console.log('  CODECOMBAT RUN vs SUBMIT & VERDICT ENGINE TESTS');
  console.log('====================================================\\n');

  await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/codecombat');

  // Test 1: RUN 1
  console.log('[1] RUN (Two Sum Correct C++)...');
  const run1 = await judgeService.judge({ problemId: 'two-sum', code: correctTwoSumCpp, language: 'cpp', mode: 'run' });
  console.log(`    Status: ${run1.status} (${run1.passed}/${run1.total} tests) - Execution Time: ${run1.executionTimeMs}ms`);
  if (run1.status !== 'Accepted' || run1.passed !== 3) throw new Error('RUN 1 failed');
  console.log('    ✅ PASSED\\n');

  // Test 2: SUBMIT 1
  console.log('[2] SUBMIT (Two Sum Correct C++)...');
  const sub1 = await judgeService.judge({ problemId: 'two-sum', code: correctTwoSumCpp, language: 'cpp', mode: 'submit' });
  console.log(`    Status: ${sub1.status} (${sub1.passed}/${sub1.total} tests) - Execution Time: ${sub1.executionTimeMs}ms`);
  if (sub1.status !== 'Accepted' || sub1.passed !== 8) throw new Error('SUBMIT 1 failed');
  console.log('    ✅ PASSED\\n');

  // Test 3: RUN 2 (Deterministic verification)
  console.log('[3] RUN AGAIN (Deterministic check)...');
  const run2 = await judgeService.judge({ problemId: 'two-sum', code: correctTwoSumCpp, language: 'cpp', mode: 'run' });
  console.log(`    Status: ${run2.status} (${run2.passed}/${run2.total} tests)`);
  if (run2.status !== 'Accepted' || run2.passed !== 3) throw new Error('RUN 2 failed');
  console.log('    ✅ PASSED\\n');

  // Test 4: SUBMIT 2 (Deterministic verification)
  console.log('[4] SUBMIT AGAIN (Deterministic check)...');
  const sub2 = await judgeService.judge({ problemId: 'two-sum', code: correctTwoSumCpp, language: 'cpp', mode: 'submit' });
  console.log(`    Status: ${sub2.status} (${sub2.passed}/${sub2.total} tests)`);
  if (sub2.status !== 'Accepted' || sub2.passed !== 8) throw new Error('SUBMIT 2 failed');
  console.log('    ✅ PASSED\\n');

  // Test 5: Wrong Answer
  console.log('[5] Intentionally Wrong Answer...');
  const waRes = await judgeService.judge({ problemId: 'two-sum', code: wrongTwoSumCpp, language: 'cpp', mode: 'run' });
  console.log(`    Status: ${waRes.status} (${waRes.passed}/${waRes.total} tests)`);
  if (waRes.status !== 'Wrong Answer') throw new Error('Wrong answer was not caught');
  console.log('    ✅ PASSED\\n');

  // Test 6: Syntax / Compilation Error
  console.log('[6] Syntax / Compilation Error...');
  const ceRes = await judgeService.judge({ problemId: 'two-sum', code: syntaxErrorCpp, language: 'cpp', mode: 'run' });
  console.log(`    Status: ${ceRes.status}`);
  if (ceRes.status !== 'Compilation Error') throw new Error('Compilation error was not caught');
  console.log('    ✅ PASSED\\n');

  // Test 7: Missing Return
  console.log('[7] Missing Return...');
  const mrRes = await judgeService.judge({ problemId: 'two-sum', code: missingReturnCpp, language: 'cpp', mode: 'run' });
  console.log(`    Status: ${mrRes.status}`);
  if (mrRes.status === 'Accepted') throw new Error('Missing return was falsely accepted!');
  console.log('    ✅ PASSED\\n');

  // Test 8: Timeout / Infinite Loop
  console.log('[8] Time Limit Exceeded (Infinite Loop)...');
  const tleRes = await judgeService.judge({ problemId: 'two-sum', code: timeoutCpp, language: 'cpp', mode: 'run' });
  console.log(`    Status: ${tleRes.status}`);
  if (tleRes.status !== 'Time Limit Exceeded') throw new Error('Timeout was not caught');
  console.log('    ✅ PASSED\\n');

  // Test 9: Custom Test Case
  console.log('[9] Custom Test Case Execution...');
  const customRes = await judgeService.judge({
    problemId: 'two-sum',
    code: correctTwoSumCpp,
    language: 'cpp',
    mode: 'run',
    customTestCases: [{ id: 99, input: { nums: [10, 20, 30, 40], target: 50 }, expected: [1, 2] }]
  });
  console.log(`    Status: ${customRes.status} (${customRes.passed}/${customRes.total} tests)`);
  if (customRes.status !== 'Accepted' || customRes.passed !== 1) throw new Error('Custom test failed');
  console.log('    ✅ PASSED\\n');

  console.log('====================================================');
  console.log('  ALL 9 RUN/SUBMIT/VERDICT CHECKS PASSED (100%)');
  console.log('====================================================');

  await mongoose.disconnect();
  process.exit(0);
}

runTests().catch(err => {
  console.error('Test failed:', err);
  process.exit(1);
});
