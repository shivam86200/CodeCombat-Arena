/**
 * testRegression.js
 * Multi-category regression test suite verifying the Judge Engine across
 * Arrays, Strings, Hashing, Two Pointers, Stack, Backtracking, DP, Trees, and Matrix problems.
 */

const dotenv = require('dotenv');
const path = require('path');
const mongoose = require('mongoose');
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const judgeService = require('../services/judgeService');

async function runRegressionSuite() {
  console.log('====================================================');
  console.log('  CODECOMBAT DSA JUDGE MULTI-CATEGORY REGRESSION');
  console.log('====================================================\n');

  try {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/codecombat');
  } catch (e) {}

  let passed = 0;
  let total = 0;

  async function testCase(category, title, params, expectedVerdict) {
    total++;
    process.stdout.write(`[${total}] [${category}] ${title} (${params.language}) ... `);
    try {
      const res = await judgeService.judge(params);
      if (res.status === expectedVerdict) {
        console.log(`✅ PASSED (${res.status}, ${res.passed}/${res.total})`);
        passed++;
      } else {
        console.log(`❌ FAILED (Expected: ${expectedVerdict}, Got: ${res.status})`);
        if (res.error) console.log(`   Error: ${res.error}`);
      }
    } catch (e) {
      console.log(`❌ EXCEPTION: ${e.message}`);
    }
  }

  // 1. Array / Hashing: Two Sum (C++, Java, Python, JS)
  const twoSumCases = [
    { id: 1, input: { nums: [2, 7, 11, 15], target: 9 }, expected: [0, 1] },
    { id: 2, input: { nums: [3, 2, 4], target: 6 }, expected: [1, 2] },
    { id: 3, input: { nums: [3, 3], target: 6 }, expected: [0, 1] }
  ];

  await testCase('Arrays', 'Two Sum (C++)', {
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
    customTestCases: twoSumCases,
    problemId: 'two-sum'
  }, 'Accepted');

  await testCase('Arrays', 'Two Sum (Java)', {
    code: `class Solution {
    public int[] twoSum(int[] nums, int target) {
        Map<Integer, Integer> map = new HashMap<>();
        for (int i = 0; i < nums.length; i++) {
            int comp = target - nums[i];
            if (map.containsKey(comp)) return new int[] { map.get(comp), i };
            map.put(nums[i], i);
        }
        return new int[0];
    }
}`,
    language: 'java',
    customTestCases: twoSumCases,
    problemId: 'two-sum'
  }, 'Accepted');

  await testCase('Arrays', 'Two Sum (Python)', {
    code: `class Solution:
    def twoSum(self, nums: List[int], target: int) -> List[int]:
        seen = {}
        for i, n in enumerate(nums):
            if target - n in seen:
                return [seen[target - n], i]
            seen[n] = i
        return []`,
    language: 'python',
    customTestCases: twoSumCases,
    problemId: 'two-sum'
  }, 'Accepted');

  await testCase('Arrays', 'Two Sum (JavaScript)', {
    code: `function twoSum(nums, target) {
  const map = new Map();
  for (let i = 0; i < nums.length; i++) {
    if (map.has(target - nums[i])) return [map.get(target - nums[i]), i];
    map.set(nums[i], i);
  }
  return [];
}`,
    language: 'javascript',
    customTestCases: twoSumCases,
    problemId: 'two-sum'
  }, 'Accepted');

  // 2. Stack: Valid Parentheses
  const validParenCases = [
    { id: 1, input: { s: '()' }, expected: true },
    { id: 2, input: { s: '()[]{}' }, expected: true },
    { id: 3, input: { s: '(]' }, expected: false }
  ];

  await testCase('Stack', 'Valid Parentheses (C++)', {
    code: `class Solution {
public:
    bool isValid(string s) {
        stack<char> st;
        for (char c : s) {
            if (c == '(') st.push(')');
            else if (c == '{') st.push('}');
            else if (c == '[') st.push(']');
            else {
                if (st.empty() || st.top() != c) return false;
                st.pop();
            }
        }
        return st.empty();
    }
};`,
    language: 'cpp',
    customTestCases: validParenCases,
    problemId: 'valid-parentheses'
  }, 'Accepted');

  // 3. String: Longest Palindromic Substring
  const palindromeCases = [
    { id: 1, input: { s: 'babad' }, expected: 'bab' },
    { id: 2, input: { s: 'cbbd' }, expected: 'bb' }
  ];

  await testCase('String', 'Longest Palindrome (Python)', {
    code: `class Solution:
    def longestPalindrome(self, s: str) -> str:
        if not s:
            return ""
        res = ""
        for i in range(len(s)):
            # Odd
            l, r = i, i
            while l >= 0 and r < len(s) and s[l] == s[r]:
                if (r - l + 1) > len(res):
                    res = s[l:r+1]
                l -= 1
                r += 1
            # Even
            l, r = i, i + 1
            while l >= 0 and r < len(s) and s[l] == s[r]:
                if (r - l + 1) > len(res):
                    res = s[l:r+1]
                l -= 1
                r += 1
        return res`,
    language: 'python',
    customTestCases: palindromeCases,
    problemId: 'longest-palindromic-substring'
  }, 'Accepted');

  // 4. Binary Search: Search in Rotated Sorted Array
  const bsCases = [
    { id: 1, input: { nums: [4, 5, 6, 7, 0, 1, 2], target: 0 }, expected: 4 },
    { id: 2, input: { nums: [4, 5, 6, 7, 0, 1, 2], target: 3 }, expected: -1 }
  ];

  await testCase('Binary Search', 'Search Rotated Array (C++)', {
    code: `class Solution {
public:
    int search(vector<int>& nums, int target) {
        int l = 0, r = nums.size() - 1;
        while (l <= r) {
            int mid = l + (r - l) / 2;
            if (nums[mid] == target) return mid;
            if (nums[l] <= nums[mid]) {
                if (target >= nums[l] && target < nums[mid]) r = mid - 1;
                else l = mid + 1;
            } else {
                if (target > nums[mid] && target <= nums[r]) l = mid + 1;
                else r = mid - 1;
            }
        }
        return -1;
    }
};`,
    language: 'cpp',
    customTestCases: bsCases,
    problemId: 'search-rotated-array'
  }, 'Accepted');

  // 5. Backtracking: Subsets (2D Vector Return)
  const subsetsCases = [
    { id: 1, input: { nums: [1, 2] }, expected: [[], [1], [2], [1, 2]] }
  ];

  await testCase('Backtracking', 'Subsets (C++)', {
    code: `class Solution {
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
};`,
    language: 'cpp',
    customTestCases: subsetsCases,
    problemId: 'subsets'
  }, 'Accepted');

  // 6. DP: Climbing Stairs
  const climbCases = [
    { id: 1, input: { n: 2 }, expected: 2 },
    { id: 2, input: { n: 3 }, expected: 3 }
  ];

  await testCase('DP', 'Climbing Stairs (Java)', {
    code: `class Solution {
    public int climbStairs(int n) {
        if (n <= 2) return n;
        int a = 1, b = 2;
        for (int i = 3; i <= n; i++) {
            int temp = a + b;
            a = b;
            b = temp;
        }
        return b;
    }
}`,
    language: 'java',
    customTestCases: climbCases,
    problemId: 'climbing-stairs'
  }, 'Accepted');

  // 7. Matrix: Rotate Image (2D Vector)
  const matrixCases = [
    { id: 1, input: { matrix: [[1, 2], [3, 4]] }, expected: [[3, 1], [4, 2]] }
  ];

  await testCase('Matrix', 'Rotate Image (C++)', {
    code: `class Solution {
public:
    vector<vector<int>> rotateImage(vector<vector<int>>& matrix) {
        int n = matrix.size();
        vector<vector<int>> res(n, vector<int>(n));
        for (int i = 0; i < n; i++) {
            for (int j = 0; j < n; j++) {
                res[j][n - 1 - i] = matrix[i][j];
            }
        }
        return res;
    }
};`,
    language: 'cpp',
    customTestCases: matrixCases,
    problemId: 'rotate-image'
  }, 'Accepted');

  // 8. Math / String: Fraction to Recurring Decimal (C++)
  const fracCases = [
    { id: 1, input: { numerator: 1, denominator: 2 }, expected: '0.5' },
    { id: 2, input: { numerator: 2, denominator: 1 }, expected: '2' },
    { id: 3, input: { numerator: 4, denominator: 333 }, expected: '0.(012)' },
    { id: 4, input: { numerator: 1, denominator: 6 }, expected: '0.1(6)' },
    { id: 5, input: { numerator: -50, denominator: 8 }, expected: '-6.25' }
  ];

  await testCase('Math/String', 'Fraction to Recurring Decimal (C++)', {
    code: `#include <bits/stdc++.h>
using namespace std;

class Solution {
public:
    string fractionToDecimal(int numerator, int denominator) {
        if (numerator == 0) return "0";
        string result = "";
        if ((numerator < 0) ^ (denominator < 0)) result += "-";
        
        long long num = abs((long long)numerator);
        long long den = abs((long long)denominator);
        
        result += to_string(num / den);
        long long rem = num % den;
        if (rem == 0) return result;
        
        result += ".";
        unordered_map<long long, int> map;
        while (rem != 0) {
            if (map.find(rem) != map.end()) {
                result.insert(map[rem], "(");
                result += ")";
                break;
            }
            map[rem] = result.size();
            rem *= 10;
            result += to_string(rem / den);
            rem %= den;
        }
        return result;
    }
};`,
    language: 'cpp',
    customTestCases: fracCases,
    problemId: 'fraction-to-recurring-decimal'
  }, 'Accepted');

  // 9. Math / String: Fraction to Recurring Decimal (Python)
  await testCase('Math/String', 'Fraction to Recurring Decimal (Python)', {
    code: `class Solution:
    def fractionToDecimal(self, numerator: int, denominator: int) -> str:
        if numerator == 0:
            return "0"
        res = []
        if (numerator < 0) ^ (denominator < 0):
            res.append("-")
        num, den = abs(numerator), abs(denominator)
        res.append(str(num // den))
        rem = num % den
        if rem == 0:
            return "".join(res)
        res.append(".")
        seen = {}
        while rem != 0:
            if rem in seen:
                res.insert(seen[rem], "(")
                res.append(")")
                break
            seen[rem] = len(res)
            rem *= 10
            res.append(str(rem // den))
            rem %= den
        return "".join(res)`,
    language: 'python',
    customTestCases: fracCases,
    problemId: 'fraction-to-recurring-decimal'
  }, 'Accepted');

  // 10. Dynamic Programming: Coin Change (C++)
  const coinCases = [
    { id: 1, input: { coins: [1, 2, 5], amount: 11 }, expected: 3 },
    { id: 2, input: { coins: [2], amount: 3 }, expected: -1 },
    { id: 3, input: { coins: [1], amount: 0 }, expected: 0 }
  ];

  await testCase('DP', 'Coin Change (C++)', {
    code: `class Solution {
public:
    int coinChange(vector<int>& coins, int amount) {
        vector<int> dp(amount + 1, amount + 1);
        dp[0] = 0;
        for (int i = 1; i <= amount; i++) {
            for (int c : coins) {
                if (i >= c) dp[i] = min(dp[i], dp[i - c] + 1);
            }
        }
        return dp[amount] > amount ? -1 : dp[amount];
    }
};`,
    language: 'cpp',
    customTestCases: coinCases,
    problemId: 'coin-change'
  }, 'Accepted');

  console.log('\n====================================================');
  console.log(`  REGRESSION SUMMARY: ${passed} / ${total} TESTS PASSED (${Math.round((passed / total) * 100)}%)`);
  console.log('====================================================\n');

  try {
    await mongoose.disconnect();
  } catch (e) {}
}

runRegressionSuite().catch(e => {
  console.error(e);
  process.exit(1);
});
