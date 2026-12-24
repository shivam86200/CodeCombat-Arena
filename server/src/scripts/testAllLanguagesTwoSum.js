/**
 * testAllLanguagesTwoSum.js
 * End-to-end automated compiler & execution audit script for CODECOMBAT.
 * Tests JavaScript, Python, C++, Java, and C across 5 Two Sum test cases
 * as well as Syntax/Compilation Errors, Runtime Errors, Wrong Answers, and TLE.
 */

const judgeService = require('../services/judgeService');

const TWO_SUM_TEST_CASES = [
  { id: 1, input: { nums: [2, 7, 11, 15], target: 9 }, expected: [0, 1] },
  { id: 2, input: { nums: [3, 2, 4], target: 6 }, expected: [1, 2] },
  { id: 3, input: { nums: [3, 3], target: 6 }, expected: [0, 1] },
  { id: 4, input: { nums: [-1, -2, -3, -4, -5], target: -8 }, expected: [2, 4] },
  { id: 5, input: { nums: [0, 4, 3, 0], target: 0 }, expected: [0, 3] }
];

const LANGUAGES = [
  {
    name: 'JavaScript',
    key: 'javascript',
    correctCode: `
function twoSum(nums, target) {
    const map = new Map();
    for (let i = 0; i < nums.length; i++) {
        const diff = target - nums[i];
        if (map.has(diff)) {
            return [map.get(diff), i];
        }
        map.set(nums[i], i);
    }
    return [];
}`,
    wrongCode: `
function twoSum(nums, target) {
    return [0, 0];
}`,
    syntaxErrorCode: `
function twoSum(nums, target) {
    return [0
`,
    runtimeErrorCode: `
function twoSum(nums, target) {
    const obj = null;
    return obj.nonExistentMethod();
}`,
    tleCode: `
function twoSum(nums, target) {
    while(true) {}
}`
  },
  {
    name: 'Python',
    key: 'python',
    correctCode: `
class Solution:
    def twoSum(self, nums: list[int], target: int) -> list[int]:
        seen = {}
        for i, num in enumerate(nums):
            diff = target - num
            if diff in seen:
                return [seen[diff], i]
            seen[num] = i
        return []
`,
    wrongCode: `
class Solution:
    def twoSum(self, nums: list[int], target: int) -> list[int]:
        return [0, 0]
`,
    syntaxErrorCode: `
class Solution
    def twoSum(self, nums, target)
        return []
`,
    runtimeErrorCode: `
class Solution:
    def twoSum(self, nums: list[int], target: int) -> list[int]:
        return 1 / 0
`,
    tleCode: `
class Solution:
    def twoSum(self, nums: list[int], target: int) -> list[int]:
        while True:
            pass
`
  },
  {
    name: 'C++',
    key: 'cpp',
    correctCode: `
class Solution {
public:
    vector<int> twoSum(vector<int>& nums, int target) {
        unordered_map<int, int> mp;
        for (int i = 0; i < nums.size(); i++) {
            int comp = target - nums[i];
            if (mp.count(comp)) {
                return {mp[comp], i};
            }
            mp[nums[i]] = i;
        }
        return {};
    }
};
`,
    wrongCode: `
class Solution {
public:
    vector<int> twoSum(vector<int>& nums, int target) {
        return {0, 0};
    }
};
`,
    syntaxErrorCode: `
class Solution {
public:
    vector<int> twoSum(vector<int>& nums, int target) {
        int x = 10
        return {};
    }
};
`,
    runtimeErrorCode: `
class Solution {
public:
    vector<int> twoSum(vector<int>& nums, int target) {
        throw runtime_error("Explicit C++ runtime failure");
    }
};
`,
    tleCode: `
class Solution {
public:
    vector<int> twoSum(vector<int>& nums, int target) {
        while(true) {}
        return {};
    }
};
`
  },
  {
    name: 'Java',
    key: 'java',
    correctCode: `
class Solution {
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
}
`,
    wrongCode: `
class Solution {
    public int[] twoSum(int[] nums, int target) {
        return new int[] { 0, 0 };
    }
}
`,
    syntaxErrorCode: `
class Solution {
    public int[] twoSum(int[] nums, int target) {
        int x = 10
        return new int[0];
    }
}
`,
    runtimeErrorCode: `
class Solution {
    public int[] twoSum(int[] nums, int target) {
        throw new RuntimeException("Explicit Java Exception");
    }
}
`,
    tleCode: `
class Solution {
    public int[] twoSum(int[] nums, int target) {
        while(true) {}
    }
}
`
  },
  {
    name: 'C',
    key: 'c',
    correctCode: `
int* twoSum(int* nums, int numsSize, int target, int* returnSize) {
    *returnSize = 2;
    int* res = (int*)malloc(2 * sizeof(int));
    for (int i = 0; i < numsSize; i++) {
        for (int j = i + 1; j < numsSize; j++) {
            if (nums[i] + nums[j] == target) {
                res[0] = i;
                res[1] = j;
                return res;
            }
        }
    }
    return res;
}
`,
    wrongCode: `
int* twoSum(int* nums, int numsSize, int target, int* returnSize) {
    *returnSize = 2;
    int* res = (int*)malloc(2 * sizeof(int));
    res[0] = 0;
    res[1] = 0;
    return res;
}
`,
    syntaxErrorCode: `
int* twoSum(int* nums, int numsSize, int target, int* returnSize) {
    int x = 10
    return NULL;
}
`,
    runtimeErrorCode: `
int* twoSum(int* nums, int numsSize, int target, int* returnSize) {
    int* ptr = NULL;
    *ptr = 42;
    return NULL;
}
`,
    tleCode: `
int* twoSum(int* nums, int numsSize, int target, int* returnSize) {
    while(1) {}
    return NULL;
}
`
  }
];

async function runAudit() {
  console.log('===========================================================');
  console.log('  CODECOMBAT COMPLETE END-TO-END COMPILER AUDIT SUITE');
  console.log('===========================================================');

  const summaryResults = [];
  let totalTests = 0;
  let passedTests = 0;

  for (const lang of LANGUAGES) {
    console.log(`\n--- Auditing Language: ${lang.name} (${lang.key}) ---`);
    const langResults = {
      language: lang.name,
      key: lang.key,
      validStatus: false,
      syntaxStatus: false,
      runtimeStatus: false,
      wrongAnswerStatus: false,
      tleStatus: false,
      testCasesPassed: 0,
      totalTestCases: TWO_SUM_TEST_CASES.length
    };

    // 1. Valid Solution (5 Test Cases)
    totalTests++;
    try {
      const res = await judgeService.judge({
        problemId: 'two-sum',
        problemObj: { title: 'Two Sum', slug: 'two-sum' },
        code: lang.correctCode,
        language: lang.key,
        mode: 'submit',
        customTestCases: TWO_SUM_TEST_CASES
      });

      const passCount = res.passed !== undefined ? res.passed : res.passCount;
      const totalCount = res.total !== undefined ? res.total : res.totalCount;

      if (res.status === 'Accepted' && passCount === TWO_SUM_TEST_CASES.length) {
        console.log(`  [PASS] Valid Solution: ${passCount}/${totalCount} test cases passed. (${res.executionTimeMs || res.executionTime || 0}ms)`);
        langResults.validStatus = true;
        langResults.testCasesPassed = passCount;
        passedTests++;
      } else {
        console.log(`  [FAIL] Valid Solution: Expected Accepted, got status=${res.status}, passed=${passCount}/${totalCount}`);
        console.log(`         Error: ${res.error || 'N/A'}`);
      }
    } catch (err) {
      console.log(`  [FAIL] Valid Solution threw exception: ${err.message}`);
    }

    // 2. Syntax / Compilation Error
    totalTests++;
    try {
      const res = await judgeService.judge({
        problemId: 'two-sum',
        problemObj: { title: 'Two Sum', slug: 'two-sum' },
        code: lang.syntaxErrorCode,
        language: lang.key,
        mode: 'submit',
        customTestCases: TWO_SUM_TEST_CASES
      });

      const isErrorVerdict = res.status === 'Compilation Error' || res.status === 'Runtime Error';
      if (isErrorVerdict) {
        console.log(`  [PASS] Syntax Error: Correctly caught with status='${res.status}'.`);
        langResults.syntaxStatus = true;
        passedTests++;
      } else {
        console.log(`  [FAIL] Syntax Error: Expected Compilation/Runtime Error, got status='${res.status}'`);
      }
    } catch (err) {
      console.log(`  [FAIL] Syntax Error test threw exception: ${err.message}`);
    }

    // 3. Runtime Error
    totalTests++;
    try {
      const res = await judgeService.judge({
        problemId: 'two-sum',
        problemObj: { title: 'Two Sum', slug: 'two-sum' },
        code: lang.runtimeErrorCode,
        language: lang.key,
        mode: 'submit',
        customTestCases: TWO_SUM_TEST_CASES
      });

      if (res.status === 'Runtime Error') {
        console.log(`  [PASS] Runtime Error: Correctly caught with status='Runtime Error'.`);
        langResults.runtimeStatus = true;
        passedTests++;
      } else {
        console.log(`  [FAIL] Runtime Error: Expected Runtime Error, got status='${res.status}'`);
      }
    } catch (err) {
      console.log(`  [FAIL] Runtime Error test threw exception: ${err.message}`);
    }

    // 4. Wrong Answer
    totalTests++;
    try {
      const res = await judgeService.judge({
        problemId: 'two-sum',
        problemObj: { title: 'Two Sum', slug: 'two-sum' },
        code: lang.wrongCode,
        language: lang.key,
        mode: 'submit',
        customTestCases: TWO_SUM_TEST_CASES
      });

      if (res.status === 'Wrong Answer') {
        console.log(`  [PASS] Wrong Answer: Correctly identified with status='Wrong Answer'.`);
        langResults.wrongAnswerStatus = true;
        passedTests++;
      } else {
        console.log(`  [FAIL] Wrong Answer: Expected Wrong Answer, got status='${res.status}'`);
      }
    } catch (err) {
      console.log(`  [FAIL] Wrong Answer test threw exception: ${err.message}`);
    }

    // 5. Time Limit Exceeded (TLE)
    totalTests++;
    try {
      const res = await judgeService.judge({
        problemId: 'two-sum',
        problemObj: { title: 'Two Sum', slug: 'two-sum' },
        code: lang.tleCode,
        language: lang.key,
        mode: 'submit',
        customTestCases: TWO_SUM_TEST_CASES
      });

      if (res.status === 'Time Limit Exceeded') {
        console.log(`  [PASS] TLE: Correctly terminated with status='Time Limit Exceeded'.`);
        langResults.tleStatus = true;
        passedTests++;
      } else {
        console.log(`  [FAIL] TLE: Expected Time Limit Exceeded, got status='${res.status}'`);
      }
    } catch (err) {
      console.log(`  [FAIL] TLE test threw exception: ${err.message}`);
    }

    summaryResults.push(langResults);
  }

  console.log('\n===========================================================');
  console.log('  FINAL COMPILER AUDIT RESULTS SUMMARY');
  console.log('===========================================================');
  console.table(summaryResults.map(r => ({
    Language: r.language,
    'Valid TwoSum (5/5)': r.validStatus ? 'PASS (5/5)' : 'FAIL',
    'Syntax Error': r.syntaxStatus ? 'PASS' : 'FAIL',
    'Runtime Error': r.runtimeStatus ? 'PASS' : 'FAIL',
    'Wrong Answer': r.wrongAnswerStatus ? 'PASS' : 'FAIL',
    'TLE Timeout': r.tleStatus ? 'PASS' : 'FAIL',
    Status: (r.validStatus && r.syntaxStatus && r.runtimeStatus && r.wrongAnswerStatus && r.tleStatus) ? 'PASS' : 'FAIL'
  })));

  console.log(`\nOverall Success Rate: ${passedTests} / ${totalTests} tests passed (${Math.round((passedTests/totalTests)*100)}%)\n`);
}

runAudit().catch(err => {
  console.error('Fatal audit error:', err);
  process.exit(1);
});
