/**
 * testJudge.js
 * Automated comprehensive test suite for the CODECOMBAT Judge Engine.
 * Tests execution, sandboxing, error diagnostics, output comparison, and
 * 2D vector matching across C, C++, Java, Python, and JavaScript.
 */

const dotenv = require('dotenv');
const path = require('path');
const mongoose = require('mongoose');
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const judgeService = require('../services/judgeService');

async function runJudgeTestSuite() {
  console.log('====================================================');
  console.log('  CODECOMBAT DSA JUDGE AUTOMATED TEST SUITE');
  console.log('====================================================\n');

  try {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/codecombat');
  } catch (e) {}

  let passedTests = 0;
  let totalTests = 0;

  async function assertJudgeCase(description, params, expectedVerdict) {
    totalTests++;
    process.stdout.write(`[TEST ${totalTests}] ${description} ... `);
    try {
      const res = await judgeService.judge(params);
      if (res.status === expectedVerdict) {
        console.log(`✅ PASSED (Verdict: ${res.status}, ${res.passed}/${res.total})`);
        passedTests++;
      } else {
        console.log(`❌ FAILED (Expected: ${expectedVerdict}, Got: ${res.status})`);
        if (res.error) console.log(`   Error: ${res.error}`);
      }
    } catch (e) {
      console.log(`❌ EXCEPTION: ${e.message}`);
    }
  }

  const sampleProblem = {
    title: 'Two Sum',
    slug: 'two-sum',
    functionSignature: {
      name: 'twoSum',
      returnType: 'vector<int>',
      params: [
        { name: 'nums', type: 'vector<int>&' },
        { name: 'target', type: 'int' }
      ]
    },
    testCases: [
      { id: 1, input: { nums: [2, 7, 11, 15], target: 9 }, expected: [0, 1] },
      { id: 2, input: { nums: [3, 2, 4], target: 6 }, expected: [1, 2] }
    ]
  };

  // 1. JavaScript Tests
  await assertJudgeCase(
    'JavaScript: Correct Two Sum solution',
    {
      code: `function twoSum(nums, target) {
  const map = new Map();
  for (let i = 0; i < nums.length; i++) {
    const comp = target - nums[i];
    if (map.has(comp)) return [map.get(comp), i];
    map.set(nums[i], i);
  }
  return [];
}`,
      language: 'javascript',
      customTestCases: sampleProblem.testCases,
      problemId: 'two-sum'
    },
    'Accepted'
  );

  await assertJudgeCase(
    'JavaScript: Wrong Answer calculation',
    {
      code: `function twoSum(nums, target) { return [0, 0]; }`,
      language: 'javascript',
      customTestCases: sampleProblem.testCases,
      problemId: 'two-sum'
    },
    'Wrong Answer'
  );

  await assertJudgeCase(
    'JavaScript: Runtime Error (null access)',
    {
      code: `function twoSum(nums, target) { const x = null; return x.foo(); }`,
      language: 'javascript',
      customTestCases: sampleProblem.testCases,
      problemId: 'two-sum'
    },
    'Runtime Error'
  );

  // 2. Python Tests
  await assertJudgeCase(
    'Python: Correct Two Sum solution',
    {
      code: `class Solution:
    def twoSum(self, nums: List[int], target: int) -> List[int]:
        seen = {}
        for i, n in enumerate(nums):
            comp = target - n
            if comp in seen:
                return [seen[comp], i]
            seen[n] = i
        return []`,
      language: 'python',
      customTestCases: sampleProblem.testCases,
      problemId: 'two-sum'
    },
    'Accepted'
  );

  await assertJudgeCase(
    'Python: Syntax Error',
    {
      code: `class Solution def twoSum(self): pass`,
      language: 'python',
      customTestCases: sampleProblem.testCases,
      problemId: 'two-sum'
    },
    'Runtime Error'
  );

  await assertJudgeCase(
    'Python: Wrong Answer',
    {
      code: `class Solution:
    def twoSum(self, nums: List[int], target: int) -> List[int]:
        return [99, 99]`,
      language: 'python',
      customTestCases: sampleProblem.testCases,
      problemId: 'two-sum'
    },
    'Wrong Answer'
  );

  // 3. C++ Tests
  await assertJudgeCase(
    'C++: Correct Two Sum solution',
    {
      code: `class Solution {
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
};`,
      language: 'cpp',
      customTestCases: sampleProblem.testCases,
      problemId: 'two-sum'
    },
    'Accepted'
  );

  await assertJudgeCase(
    'C++: Compilation Error (missing semicolon)',
    {
      code: `class Solution {
public:
    vector<int> twoSum(vector<int>& nums, int target) {
        int x = 10
        return {};
    }
};`,
      language: 'cpp',
      customTestCases: sampleProblem.testCases,
      problemId: 'two-sum'
    },
    'Compilation Error'
  );

  await assertJudgeCase(
    'C++: Wrong Answer',
    {
      code: `class Solution {
public:
    vector<int> twoSum(vector<int>& nums, int target) {
        return {0, 0};
    }
};`,
      language: 'cpp',
      customTestCases: sampleProblem.testCases,
      problemId: 'two-sum'
    },
    'Wrong Answer'
  );

  // 4. Java Tests
  await assertJudgeCase(
    'Java: Correct Two Sum solution',
    {
      code: `class Solution {
    public int[] twoSum(int[] nums, int target) {
        Map<Integer, Integer> map = new HashMap<>();
        for (int i = 0; i < nums.length; i++) {
            int comp = target - nums[i];
            if (map.containsKey(comp)) {
                return new int[] { map.get(comp), i };
            }
            map.put(nums[i], i);
        }
        return new int[0];
    }
}`,
      language: 'java',
      customTestCases: sampleProblem.testCases,
      problemId: 'two-sum'
    },
    'Accepted'
  );

  await assertJudgeCase(
    'Java: Compilation Error (missing return)',
    {
      code: `class Solution {
    public int[] twoSum(int[] nums, int target) {
        int x = 10;
    }
}`,
      language: 'java',
      customTestCases: sampleProblem.testCases,
      problemId: 'two-sum'
    },
    'Compilation Error'
  );

  await assertJudgeCase(
    'Java: Wrong Answer',
    {
      code: `class Solution {
    public int[] twoSum(int[] nums, int target) {
        return new int[] { 99, 99 };
    }
}`,
      language: 'java',
      customTestCases: sampleProblem.testCases,
      problemId: 'two-sum'
    },
    'Wrong Answer'
  );

  // 5. C Tests
  await assertJudgeCase(
    'C: Full Program Output JSON',
    {
      code: `int main() {
    printf("{\\"__result\\":[0, 1]}\\n");
    return 0;
}`,
      language: 'c',
      customTestCases: [{ id: 1, input: { nums: [2, 7, 11, 15], target: 9 }, expected: [0, 1] }],
      problemId: 'two-sum'
    },
    'Accepted'
  );

  await assertJudgeCase(
    'C: Compilation Error (syntax)',
    {
      code: `int main() {
    printf("hello"
    return 0;
}`,
      language: 'c',
      customTestCases: [{ id: 1, input: {}, expected: [0, 1] }],
      problemId: 'two-sum'
    },
    'Compilation Error'
  );

  // 6. Permutations I (2D Vector check)
  const permTestCases = [
    { id: 1, input: { nums: [1, 2] }, expected: [[1, 2], [2, 1]] }
  ];

  await assertJudgeCase(
    'C++: Permutations I (2D Vector un-ordered matching)',
    {
      code: `class Solution {
public:
    vector<vector<int>> permutations(vector<int>& nums) {
        return {{2, 1}, {1, 2}};
    }
};`,
      language: 'cpp',
      customTestCases: permTestCases,
      problemId: 'permutations'
    },
    'Accepted'
  );

  console.log('\n====================================================');
  console.log(`  SUITE SUMMARY: ${passedTests} / ${totalTests} TESTS PASSED (${Math.round((passedTests / totalTests) * 100)}%)`);
  console.log('====================================================\n');

  try {
    await mongoose.disconnect();
  } catch (e) {}
}

runJudgeTestSuite().catch(e => {
  console.error(e);
  process.exit(1);
});
