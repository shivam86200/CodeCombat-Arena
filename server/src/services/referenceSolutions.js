/**
 * referenceSolutions.js
 * Trusted Reference Solutions for standard DSA problems to validate test cases,
 * generate ground-truth expected outputs, and verify problem contracts.
 */

const REFERENCE_SOLUTIONS = {
  'two-sum': (input) => {
    const nums = input.nums || [];
    const target = input.target;
    const map = new Map();
    for (let i = 0; i < nums.length; i++) {
      const comp = target - nums[i];
      if (map.has(comp)) return [map.get(comp), i];
      map.set(nums[i], i);
    }
    return [];
  },

  'valid-parentheses': (input) => {
    const s = input.s !== undefined ? input.s : (typeof input === 'string' ? input : '');
    const stack = [];
    const map = { ')': '(', '}': '{', ']': '[' };
    for (const c of s) {
      if (c === '(' || c === '{' || c === '[') {
        stack.push(c);
      } else if (map[c]) {
        if (stack.length === 0 || stack.pop() !== map[c]) return false;
      }
    }
    return stack.length === 0;
  },

  'longest-substring': (input) => {
    const s = input.s !== undefined ? input.s : (typeof input === 'string' ? input : '');
    let left = 0;
    let maxLen = 0;
    const map = new Map();
    for (let right = 0; right < s.length; right++) {
      if (map.has(s[right]) && map.get(s[right]) >= left) {
        left = map.get(s[right]) + 1;
      }
      map.set(s[right], right);
      maxLen = Math.max(maxLen, right - left + 1);
    }
    return maxLen;
  },
  'longest-substring-without-repeating-characters': (input) => REFERENCE_SOLUTIONS['longest-substring'](input),

  'merge-intervals': (input) => {
    const intervals = (input.intervals || (Array.isArray(input) ? input : [])).map(iv => [...iv]);
    if (intervals.length === 0) return [];
    intervals.sort((a, b) => a[0] - b[0]);
    const merged = [intervals[0]];
    for (let i = 1; i < intervals.length; i++) {
      const prev = merged[merged.length - 1];
      const curr = intervals[i];
      if (curr[0] <= prev[1]) {
        prev[1] = Math.max(prev[1], curr[1]);
      } else {
        merged.push(curr);
      }
    }
    return merged;
  },

  'binary-search': (input) => {
    const nums = input.nums || [];
    const target = input.target;
    let l = 0, r = nums.length - 1;
    while (l <= r) {
      const m = Math.floor(l + (r - l) / 2);
      if (nums[m] === target) return m;
      if (nums[m] < target) l = m + 1;
      else r = m - 1;
    }
    return -1;
  },

  'permutations': (input) => {
    const nums = input.nums || (Array.isArray(input) ? input : []);
    const result = [];
    const used = new Array(nums.length).fill(false);
    const backtrack = (curr) => {
      if (curr.length === nums.length) {
        result.push([...curr]);
        return;
      }
      for (let i = 0; i < nums.length; i++) {
        if (used[i]) continue;
        used[i] = true;
        curr.push(nums[i]);
        backtrack(curr);
        curr.pop();
        used[i] = false;
      }
    };
    backtrack([]);
    return result;
  },
  'permutations-i': (input) => REFERENCE_SOLUTIONS['permutations'](input),

  'subsets': (input) => {
    const nums = input.nums || (Array.isArray(input) ? input : []);
    const result = [];
    const backtrack = (start, curr) => {
      result.push([...curr]);
      for (let i = start; i < nums.length; i++) {
        curr.push(nums[i]);
        backtrack(i + 1, curr);
        curr.pop();
      }
    };
    backtrack(0, []);
    return result;
  },
  'subsets-i': (input) => REFERENCE_SOLUTIONS['subsets'](input),

  'contains-duplicate': (input) => {
    const nums = input.nums || (Array.isArray(input) ? input : []);
    const set = new Set();
    for (const num of nums) {
      if (set.has(num)) return true;
      set.add(num);
    }
    return false;
  },

  'majority-element': (input) => {
    const nums = input.nums || (Array.isArray(input) ? input : []);
    let count = 0, candidate = null;
    for (const num of nums) {
      if (count === 0) candidate = num;
      count += (num === candidate) ? 1 : -1;
    }
    return candidate;
  },

  'maximum-subarray': (input) => {
    const nums = input.nums || (Array.isArray(input) ? input : []);
    if (nums.length === 0) return 0;
    let maxSoFar = nums[0];
    let maxEndingHere = nums[0];
    for (let i = 1; i < nums.length; i++) {
      maxEndingHere = Math.max(nums[i], maxEndingHere + nums[i]);
      maxSoFar = Math.max(maxSoFar, maxEndingHere);
    }
    return maxSoFar;
  },

  'climbing-stairs': (input) => {
    const n = input.n !== undefined ? input.n : (typeof input === 'number' ? input : 0);
    if (n <= 2) return n;
    let a = 1, b = 2;
    for (let i = 3; i <= n; i++) {
      const c = a + b;
      a = b;
      b = c;
    }
    return b;
  },

  'reverse-string': (input) => {
    const s = input.s !== undefined ? input.s : (typeof input === 'string' ? input : '');
    return s.split('').reverse().join('');
  },

  'power-of-two': (input) => {
    const n = input.n !== undefined ? input.n : (typeof input === 'number' ? input : 0);
    return n > 0 && (n & (n - 1)) === 0;
  },

  'pow-x-n': (input) => {
    const x = input.x !== undefined ? input.x : 1;
    const n = input.n !== undefined ? input.n : 0;
    return Math.pow(x, n);
  },
  'powx-n': (input) => REFERENCE_SOLUTIONS['pow-x-n'](input),

  'fraction-to-recurring-decimal': (input) => {
    let num = input.numerator !== undefined ? input.numerator : (Array.isArray(input) ? input[0] : 0);
    let den = input.denominator !== undefined ? input.denominator : (Array.isArray(input) ? input[1] : 1);
    if (num === 0) return '0';
    let res = '';
    if ((num < 0) ^ (den < 0)) res += '-';
    let n = Math.abs(num);
    let d = Math.abs(den);

    res += Math.floor(n / d).toString();
    let rem = n % d;
    if (rem === 0) return res;

    res += '.';
    const map = new Map();
    while (rem !== 0) {
      if (map.has(rem)) {
        const idx = map.get(rem);
        res = res.substring(0, idx) + '(' + res.substring(idx) + ')';
        break;
      }
      map.set(rem, res.length);
      rem *= 10;
      res += Math.floor(rem / d).toString();
      rem %= d;
    }
    return res;
  },
  'fraction-to-decimal': (input) => REFERENCE_SOLUTIONS['fraction-to-recurring-decimal'](input),

  'search-in-rotated-sorted-array': (input) => {
    const nums = input.nums || [];
    const target = input.target;
    let l = 0, r = nums.length - 1;
    while (l <= r) {
      const mid = Math.floor(l + (r - l) / 2);
      if (nums[mid] === target) return mid;
      if (nums[l] <= nums[mid]) {
        if (target >= nums[l] && target < nums[mid]) r = mid - 1;
        else l = mid + 1;
      } else {
        if (target > nums[mid] && target <= nums[r]) l = mid + 1;
        else r = mid - 1;
      }
    }
    return -1;
  },
  'search-rotated-array': (input) => REFERENCE_SOLUTIONS['search-in-rotated-sorted-array'](input),

  'best-time-to-buy-and-sell-stock': (input) => {
    const prices = input.prices || input.nums || (Array.isArray(input) ? input : []);
    let minP = Infinity, maxProfit = 0;
    for (const p of prices) {
      if (p < minP) minP = p;
      else if (p - minP > maxProfit) maxProfit = p - minP;
    }
    return maxProfit;
  },

  'product-of-array-except-self': (input) => {
    const nums = input.nums || (Array.isArray(input) ? input : []);
    const n = nums.length;
    const res = new Array(n).fill(1);
    let left = 1;
    for (let i = 0; i < n; i++) {
      res[i] = left;
      left *= nums[i];
    }
    let right = 1;
    for (let i = n - 1; i >= 0; i--) {
      res[i] *= right;
      right *= nums[i];
    }
    return res;
  },

  'coin-change': (input) => {
    const coins = input.coins || [];
    const amount = input.amount !== undefined ? input.amount : 0;
    const dp = new Array(amount + 1).fill(Infinity);
    dp[0] = 0;
    for (const c of coins) {
      for (let i = c; i <= amount; i++) {
        dp[i] = Math.min(dp[i], dp[i - c] + 1);
      }
    }
    return dp[amount] === Infinity ? -1 : dp[amount];
  },

  '3sum': (input) => {
    const nums = [...(input.nums || (Array.isArray(input) ? input : []))].sort((a, b) => a - b);
    const res = [];
    for (let i = 0; i < nums.length - 2; i++) {
      if (i > 0 && nums[i] === nums[i - 1]) continue;
      let l = i + 1, r = nums.length - 1;
      while (l < r) {
        const sum = nums[i] + nums[l] + nums[r];
        if (sum === 0) {
          res.push([nums[i], nums[l], nums[r]]);
          while (l < r && nums[l] === nums[l + 1]) l++;
          while (l < r && nums[r] === nums[r - 1]) r--;
          l++; r--;
        } else if (sum < 0) {
          l++;
        } else {
          r--;
        }
      }
    }
    return res;
  },

  'reverse-linked-list': (input) => {
    const head = input.head || input.nums || (Array.isArray(input) ? input : []);
    return [...head].reverse();
  },

  'palindrome-linked-list': (input) => {
    const head = input.head || input.nums || (Array.isArray(input) ? input : []);
    return head.join(',') === [...head].reverse().join(',');
  },
};

/**
 * Executes trusted reference solution for a slug and input
 */
function runReferenceSolution(slug, input) {
  const normSlug = (slug || '').toLowerCase();
  const fn = REFERENCE_SOLUTIONS[normSlug];
  if (!fn) return null;
  try {
    return fn(input);
  } catch (e) {
    return null;
  }
}

module.exports = {
  REFERENCE_SOLUTIONS,
  runReferenceSolution
};
