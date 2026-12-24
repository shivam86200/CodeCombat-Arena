/**
 * testSourceIntegrity.js
 * Explicitly tests that raw C++ source code symbols (<, >, &, ", <<, >>)
 * are NEVER converted into HTML entities (&lt;, &gt;, &amp;, &quot;)
 * and that Two Sum compiles and executes cleanly with full template fidelity.
 */

const dotenv = require('dotenv');
const path = require('path');
const mongoose = require('mongoose');
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const judgeService = require('../services/judgeService');
const { normalizeRawSourceCode } = require('../services/judgeService');

async function runIntegrityTests() {
  console.log('====================================================');
  console.log('  CODECOMBAT SOURCE INTEGRITY & ENTITY TEST SUITE');
  console.log('====================================================\n');

  try {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/codecombat');
  } catch (e) {}

  let passed = 0;
  let total = 0;

  function assertEqual(desc, actual, expected) {
    total++;
    process.stdout.write(`[${total}] ${desc} ... `);
    if (actual === expected) {
      console.log(`✅ PASSED`);
      passed++;
    } else {
      console.log(`❌ FAILED (Expected: ${expected}, Got: ${actual})`);
    }
  }

  // 1. Test Entity Decoder Integrity
  assertEqual(
    'normalizeRawSourceCode: preserves raw vector<int>',
    normalizeRawSourceCode('vector<int> nums;'),
    'vector<int> nums;'
  );

  assertEqual(
    'normalizeRawSourceCode: unescapes &lt; and &gt;',
    normalizeRawSourceCode('vector&lt;vector&lt;int&gt;&gt; matrix;'),
    'vector<vector<int>> matrix;'
  );

  assertEqual(
    'normalizeRawSourceCode: unescapes &amp; reference',
    normalizeRawSourceCode('vector<int>&amp; nums'),
    'vector<int>& nums'
  );

  assertEqual(
    'normalizeRawSourceCode: preserves C++ stream shift << and >>',
    normalizeRawSourceCode('cout << x; cin >> y;'),
    'cout << x; cin >> y;'
  );

  assertEqual(
    'normalizeRawSourceCode: preserves comparison if (a < b && c > d)',
    normalizeRawSourceCode('if (a < b && c > d)'),
    'if (a < b && c > d)'
  );

  // 2. Test Real Compilation of C++ with all template types
  const complexCppCode = `
class Solution {
public:
    vector<int> twoSum(vector<int>& nums, int target) {
        unordered_map<int, int> seen;
        for (int i = 0; i < nums.size(); i++) {
            int comp = target - nums[i];
            if (seen.count(comp)) {
                return {seen[comp], i};
            }
            if (nums[i] < target) {
                seen[nums[i]] = i;
            } else {
                seen[nums[i]] = i;
            }
        }
        return {};
    }
};`;

  total++;
  process.stdout.write(`[${total}] C++ Two Sum with template <int> and comparison (<) ... `);
  const res1 = await judgeService.judge({
    code: complexCppCode,
    language: 'cpp',
    customTestCases: [
      { id: 1, input: { nums: [2, 7, 11, 15], target: 9 }, expected: [0, 1] },
      { id: 2, input: { nums: [3, 2, 4], target: 6 }, expected: [1, 2] },
      { id: 3, input: { nums: [3, 3], target: 6 }, expected: [0, 1] }
    ],
    problemId: 'two-sum'
  });

  if (res1.status === 'Accepted' && res1.passed === 3) {
    console.log(`✅ PASSED (Accepted, 3/3 passed in ${res1.executionTimeMs}ms)`);
    passed++;
  } else {
    console.log(`❌ FAILED (Status: ${res1.status}, Error: ${res1.error})`);
  }

  // 3. Test 2D Vector Return C++
  const nested2DCppCode = `
class Solution {
public:
    vector<vector<int>> subsets(vector<int>& nums) {
        vector<vector<int>> res = {{}};
        for (int num : nums) {
            int n = res.size();
            for (int i = 0; i < n; i++) {
                vector<int> sub = res[i];
                sub.push_back(num);
                res.push_back(sub);
            }
        }
        return res;
    }
};`;

  total++;
  process.stdout.write(`[${total}] C++ Nested Vector<vector<int>> Subsets ... `);
  const res2 = await judgeService.judge({
    code: nested2DCppCode,
    language: 'cpp',
    customTestCases: [
      { id: 1, input: { nums: [1, 2] }, expected: [[], [1], [2], [1, 2]] }
    ],
    problemId: 'subsets'
  });

  if (res2.status === 'Accepted') {
    console.log(`✅ PASSED (Accepted, 1/1 passed)`);
    passed++;
  } else {
    console.log(`❌ FAILED (Status: ${res2.status}, Error: ${res2.error})`);
  }

  console.log('\n====================================================');
  console.log(`  INTEGRITY SUMMARY: ${passed} / ${total} TESTS PASSED (${Math.round((passed / total) * 100)}%)`);
  console.log('====================================================\n');

  try {
    await mongoose.disconnect();
  } catch (e) {}
}

runIntegrityTests().catch(e => {
  console.error(e);
  process.exit(1);
});
