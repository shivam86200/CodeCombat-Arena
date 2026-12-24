/**
 * problemContract.js
 * Authoritative problem contract normalization, type extraction,
 * and starter code generator for all supported languages (C++, Java, Python, JavaScript, C).
 */

/**
 * Supported primitive and container types across languages
 */
const TYPE_MAP = {
  // Integers
  'int': { cpp: 'int', java: 'int', c: 'int', py: 'int', js: 'number', defRet: '0' },
  'long': { cpp: 'long long', java: 'long', c: 'long long', py: 'int', js: 'number', defRet: '0' },
  // Floating point
  'double': { cpp: 'double', java: 'double', c: 'double', py: 'float', js: 'number', defRet: '0.0' },
  'float': { cpp: 'float', java: 'float', c: 'float', py: 'float', js: 'number', defRet: '0.0f' },
  // Boolean
  'bool': { cpp: 'bool', java: 'boolean', c: 'bool', py: 'bool', js: 'boolean', defRet: 'false' },
  'boolean': { cpp: 'bool', java: 'boolean', c: 'bool', py: 'bool', js: 'boolean', defRet: 'false' },
  // Characters & Strings
  'char': { cpp: 'char', java: 'char', c: 'char', py: 'str', js: 'string', defRet: "' '" },
  'string': { cpp: 'string', java: 'String', c: 'char*', py: 'str', js: 'string', defRet: '""' },
  // Vectors / Arrays
  'vector<int>': { cpp: 'vector<int>', java: 'int[]', c: 'int*', py: 'List[int]', js: 'number[]', defRet: '{}' },
  'vector<string>': { cpp: 'vector<string>', java: 'String[]', c: 'char**', py: 'List[str]', js: 'string[]', defRet: '{}' },
  'vector<bool>': { cpp: 'vector<bool>', java: 'boolean[]', c: 'bool*', py: 'List[bool]', js: 'boolean[]', defRet: '{}' },
  'vector<double>': { cpp: 'vector<double>', java: 'double[]', c: 'double*', py: 'List[float]', js: 'number[]', defRet: '{}' },
  // 2D Vectors / Matrices
  'vector<vector<int>>': { cpp: 'vector<vector<int>>', java: 'int[][]', c: 'int**', py: 'List[List[int]]', js: 'number[][]', defRet: '{}' },
  'vector<vector<string>>': { cpp: 'vector<vector<string>>', java: 'String[][]', c: 'char***', py: 'List[List[str]]', js: 'string[][]', defRet: '{}' },
  'vector<vector<char>>': { cpp: 'vector<vector<char>>', java: 'char[][]', c: 'char**', py: 'List[List[str]]', js: 'string[][]', defRet: '{}' },
  // Void
  'void': { cpp: 'void', java: 'void', c: 'void', py: 'None', js: 'void', defRet: '' }
};

/**
 * Standardizes function name from slug or title to camelCase identifier
 */
function toCamelCase(str) {
  if (!str) return 'solution';
  return str
    .replace(/[^a-zA-Z0-9]+(.)/g, (_, chr) => chr.toUpperCase())
    .replace(/^[A-Z]/, c => c.toLowerCase())
    .replace(/[^a-zA-Z0-9_]/g, '');
}

/**
 * Deduces expected return type from problem attributes, title, tags, and sample outputs
 */
function deduceReturnType(problem) {
  const slug = (problem.slug || '').toLowerCase();
  const title = (problem.title || '').toLowerCase();
  const sampleExp = problem.testCases?.[0]?.expected;

  // 1. Permutations & Subsets & Combinations (2D Arrays)
  if (
    slug.includes('permutations') ||
    slug.includes('subsets') ||
    slug.includes('combination-sum') ||
    slug.includes('n-queens') ||
    slug.includes('generate-parentheses') ||
    slug.includes('all-paths')
  ) {
    if (slug.includes('-ii') && slug.includes('count')) return 'int';
    return 'vector<vector<int>>';
  }

  // 2. Interval merging & Matrix manipulation returning 2D vector
  if (slug.includes('merge-intervals') || slug.includes('insert-interval') || slug.includes('matrix-block-sum')) {
    return 'vector<vector<int>>';
  }

  // 3. Array / Vector returns
  if (
    slug.includes('two-sum') ||
    slug.includes('next-greater-element') ||
    slug.includes('product-of-array-except-self') ||
    slug.includes('find-first-and-last-position') ||
    slug.includes('sort-colors') ||
    slug.includes('rotate-array') ||
    slug.includes('daily-temperatures') ||
    slug.includes('top-k-frequent')
  ) {
    return 'vector<int>';
  }

  // 4. String array returns
  if (slug.includes('group-anagrams') || slug.includes('letter-combinations') || slug.includes('restore-ip')) {
    return 'vector<string>';
  }

  // 5. Floating point (double)
  if (
    slug.includes('pow-x-n') ||
    slug.includes('powx-n') ||
    slug.includes('median') ||
    slug.includes('average') ||
    slug.includes('probability') ||
    slug.includes('champagne-tower') ||
    slug.includes('soup-servings') ||
    (typeof sampleExp === 'number' && !Number.isInteger(sampleExp))
  ) {
    return 'double';
  }

  // 6. Character
  if (
    slug.includes('find-the-difference') ||
    slug.includes('extra-character') ||
    (typeof sampleExp === 'string' && sampleExp.length === 1 && !sampleExp.match(/^[0-9]$/))
  ) {
    return 'char';
  }

  // 7. String
  if (
    slug.includes('longest-palindromic-substring') ||
    slug.includes('decode-string') ||
    slug.includes('longest-common-prefix') ||
    slug.includes('excel-sheet-column-title') ||
    slug.includes('fraction-to-recurring') ||
    slug.includes('reverse-words') ||
    slug.includes('reorganize-string') ||
    slug.includes('largest-number') ||
    slug.includes('shortest-common-supersequence') ||
    slug.includes('count-and-say') ||
    slug.includes('simplify-path') ||
    slug.includes('minimum-window-substring') ||
    (typeof sampleExp === 'string' && sampleExp.length > 1)
  ) {
    return 'string';
  }

  // 8. Boolean
  if (
    typeof sampleExp === 'boolean' ||
    slug.startsWith('is-') ||
    slug.startsWith('has-') ||
    slug.startsWith('can-') ||
    slug.startsWith('valid-') ||
    slug.startsWith('contains-') ||
    slug.startsWith('check-') ||
    slug.includes('same-tree') ||
    slug.includes('symmetric-tree') ||
    slug.includes('isomorphic') ||
    slug.includes('palindrome') ||
    slug.includes('word-pattern') ||
    slug.includes('subtree') ||
    slug.includes('path-sum-i') ||
    slug.includes('power-of-') ||
    slug.includes('happy-number') ||
    slug.includes('valid-sudoku') ||
    slug.includes('toeplitz') ||
    slug.includes('word-search') ||
    slug.includes('lemonade-change') ||
    slug.includes('is-subsequence')
  ) {
    return 'bool';
  }

  // 9. Default to int (counting, lengths, sums, indices, DP, min/max, binary search)
  return 'int';
}

/**
 * Deduces parameter list and types from problem sample inputs and signature
 */
function deduceParameters(problem) {
  const sampleInput = problem.testCases?.[0]?.input;
  const slug = (problem.slug || '').toLowerCase();

  // 1. Deducing from sampleInput object / array / string directly
  if (sampleInput !== undefined && sampleInput !== null) {
    if (typeof sampleInput === 'object' && !Array.isArray(sampleInput)) {
      const params = [];
      for (const [key, val] of Object.entries(sampleInput)) {
        let type = 'int';
        if (typeof val === 'string') type = 'string';
        else if (typeof val === 'boolean') type = 'bool';
        else if (typeof val === 'number') type = Number.isInteger(val) ? 'int' : 'double';
        else if (Array.isArray(val)) {
          if (val.length > 0 && Array.isArray(val[0])) {
            type = 'vector<vector<int>>&';
          } else if (val.length > 0 && typeof val[0] === 'string') {
            type = 'vector<string>&';
          } else {
            type = 'vector<int>&';
          }
        }
        params.push({ name: key, type });
      }
      if (params.length > 0) return params;
    } else if (Array.isArray(sampleInput)) {
      if (sampleInput.length > 0 && Array.isArray(sampleInput[0])) {
        return [{ name: 'matrix', type: 'vector<vector<int>>&' }];
      }
      return [{ name: 'nums', type: 'vector<int>&' }];
    } else if (typeof sampleInput === 'string') {
      return [{ name: 's', type: 'string' }];
    } else if (typeof sampleInput === 'number') {
      return [{ name: 'n', type: 'int' }];
    }
  }

  // 2. If already structured in functionSignature
  if (problem.functionSignature && typeof problem.functionSignature === 'object' && Array.isArray(problem.functionSignature.params) && problem.functionSignature.params.length > 0) {
    return problem.functionSignature.params.map(p => ({
      name: p.name || 'nums',
      type: p.type || 'vector<int>&'
    }));
  }

  // 3. Slug-based heuristic fallbacks
  if (slug.includes('string') || slug.includes('parentheses') || slug.includes('palindrome') || slug.includes('prefix')) {
    return [{ name: 's', type: 'string' }];
  }
  return [{ name: 'nums', type: 'vector<int>&' }];
}

const CANONICAL_CONTRACTS = {
  'two-sum': { fn: 'twoSum', returnType: 'vector<int>', params: [{ name: 'nums', type: 'vector<int>&' }, { name: 'target', type: 'int' }] },
  'search-in-rotated-sorted-array': { fn: 'search', returnType: 'int', params: [{ name: 'nums', type: 'vector<int>&' }, { name: 'target', type: 'int' }] },
  'search-rotated-array': { fn: 'search', returnType: 'int', params: [{ name: 'nums', type: 'vector<int>&' }, { name: 'target', type: 'int' }] },
  'maximum-subarray': { fn: 'maxSubArray', returnType: 'int', params: [{ name: 'nums', type: 'vector<int>&' }] },
  'best-time-to-buy-and-sell-stock': { fn: 'maxProfit', returnType: 'int', params: [{ name: 'prices', type: 'vector<int>&' }] },
  'product-of-array-except-self': { fn: 'productExceptSelf', returnType: 'vector<int>', params: [{ name: 'nums', type: 'vector<int>&' }] },
  '3sum': { fn: 'threeSum', returnType: 'vector<vector<int>>', params: [{ name: 'nums', type: 'vector<int>&' }] },
  'container-with-most-water': { fn: 'maxArea', returnType: 'int', params: [{ name: 'height', type: 'vector<int>&' }] },
  'trapping-rain-water': { fn: 'trap', returnType: 'int', params: [{ name: 'height', type: 'vector<int>&' }] },
  'move-zeroes': { fn: 'moveZeroes', returnType: 'vector<int>', params: [{ name: 'nums', type: 'vector<int>&' }] },
  'sort-colors': { fn: 'sortColors', returnType: 'vector<int>', params: [{ name: 'nums', type: 'vector<int>&' }] },
  'coin-change': { fn: 'coinChange', returnType: 'int', params: [{ name: 'coins', type: 'vector<int>&' }, { name: 'amount', type: 'int' }] },
  'reverse-linked-list': { fn: 'reverseList', returnType: 'vector<int>', params: [{ name: 'head', type: 'vector<int>&' }] },
  'palindrome-linked-list': { fn: 'isPalindrome', returnType: 'bool', params: [{ name: 'head', type: 'vector<int>&' }] },
  'linked-list-cycle': { fn: 'hasCycle', returnType: 'bool', params: [{ name: 'head', type: 'vector<int>&' }] },
  'rotate-array': { fn: 'rotate', returnType: 'vector<int>', params: [{ name: 'nums', type: 'vector<int>&' }, { name: 'k', type: 'int' }] },
  'climbing-stairs': { fn: 'climbStairs', returnType: 'int', params: [{ name: 'n', type: 'int' }] },
  'fraction-to-recurring-decimal': { fn: 'fractionToDecimal', returnType: 'string', params: [{ name: 'numerator', type: 'int' }, { name: 'denominator', type: 'int' }] },
  'fraction-to-decimal': { fn: 'fractionToDecimal', returnType: 'string', params: [{ name: 'numerator', type: 'int' }, { name: 'denominator', type: 'int' }] },
  'binary-search': { fn: 'binarySearch', returnType: 'int', params: [{ name: 'nums', type: 'vector<int>&' }, { name: 'target', type: 'int' }] },
  'valid-parentheses': { fn: 'isValid', returnType: 'bool', params: [{ name: 's', type: 'string' }] },
  'longest-palindromic-substring': { fn: 'longestPalindrome', returnType: 'string', params: [{ name: 's', type: 'string' }] },
  'subsets': { fn: 'subsets', returnType: 'vector<vector<int>>', params: [{ name: 'nums', type: 'vector<int>&' }] },
  'subsets-i': { fn: 'subsets', returnType: 'vector<vector<int>>', params: [{ name: 'nums', type: 'vector<int>&' }] },
  'permutations': { fn: 'permute', returnType: 'vector<vector<int>>', params: [{ name: 'nums', type: 'vector<int>&' }] },
  'permutations-i': { fn: 'permutationsI', returnType: 'vector<vector<int>>', params: [{ name: 'nums', type: 'vector<int>&' }] },
};

/**
 * Builds authoritative normalized problem contract object
 */
function buildProblemContract(problem) {
  if (!problem) {
    return {
      functionName: 'solution',
      returnType: 'int',
      params: [{ name: 'nums', type: 'vector<int>&' }]
    };
  }

  const slug = (problem.slug || '').toLowerCase();
  const title = (problem.title || '').toLowerCase();

  // 1. Direct canonical hit
  if (CANONICAL_CONTRACTS[slug]) {
    const c = CANONICAL_CONTRACTS[slug];
    return {
      functionName: c.fn,
      returnType: c.returnType,
      params: c.params
    };
  }

  // 2. Mastery Challenge problems
  if (title.includes('mastery challenge')) {
    return {
      functionName: 'solve',
      returnType: 'bool',
      params: [{ name: 'data', type: 'vector<int>&' }]
    };
  }

  let fnName = '';
  if (typeof problem.functionSignature === 'string' && problem.functionSignature.trim()) {
    const match = problem.functionSignature.match(/^([a-zA-Z0-9_]+)\s*\(/);
    if (match) fnName = match[1];
  } else if (typeof problem.functionSignature === 'object' && problem.functionSignature?.name) {
    fnName = problem.functionSignature.name;
  } else if (typeof problem.functionSignature === 'object' && problem.functionSignature?.functionName) {
    fnName = problem.functionSignature.functionName;
  }

  // Avoid generic placeholder function names
  if (!fnName || fnName === 'solution') {
    fnName = toCamelCase(problem.slug || problem.title);
  }

  const returnType = (typeof problem.functionSignature === 'object' && problem.functionSignature?.returnType && problem.functionSignature.returnType !== 'auto')
    ? problem.functionSignature.returnType
    : deduceReturnType(problem);

  const params = deduceParameters(problem);

  return {
    functionName: fnName,
    returnType: returnType,
    params: params
  };
}

/**
 * Generates clean, type-safe starter code for all supported languages
 */
function generateStarterCode(contract, problemTitle = '') {
  const { functionName, returnType, params } = contract;
  const cleanRetType = returnType.replace(/&/g, '').trim();
  const typeConfig = TYPE_MAP[cleanRetType] || TYPE_MAP['int'];

  // 1. C++
  const cppParams = params.map(p => {
    let t = p.type;
    if (t === 'vector<int>') t = 'vector<int>&';
    if (t === 'vector<vector<int>>') t = 'vector<vector<int>>&';
    if (t === 'vector<string>') t = 'vector<string>&';
    return `${t} ${p.name}`;
  }).join(', ');
  const cppRet = typeConfig.cpp;
  const cppDefRet = typeConfig.defRet ? `return ${typeConfig.defRet};` : '';
  const cpp = `class Solution {
public:
    ${cppRet} ${functionName}(${cppParams}) {
        // Write your solution here
        ${cppDefRet}
    }
};`;

  // 2. Java
  const javaParams = params.map(p => {
    const cleanType = p.type.replace(/&/g, '').trim();
    const javaType = TYPE_MAP[cleanType]?.java || (cleanType.includes('vector<vector') ? 'int[][]' : cleanType.includes('vector') ? 'int[]' : cleanType);
    return `${javaType} ${p.name}`;
  }).join(', ');
  const javaRet = typeConfig.java;
  const javaDefRet = typeConfig.defRet ? (typeConfig.defRet === '{}' ? 'return null;' : `return ${typeConfig.defRet};`) : '';
  const java = `class Solution {
    public ${javaRet} ${functionName}(${javaParams}) {
        // Write your solution here
        ${javaDefRet}
    }
}`;

  // 3. Python
  const pyParams = ['self', ...params.map(p => {
    const cleanType = p.type.replace(/&/g, '').trim();
    const pyType = TYPE_MAP[cleanType]?.py || 'Any';
    return `${p.name}: ${pyType}`;
  })].join(', ');
  const pyRet = typeConfig.py;
  const py = `class Solution:
    def ${functionName}(${pyParams}) -> ${pyRet}:
        # Write your solution here
        pass`;

  // 4. JavaScript
  const jsParams = params.map(p => p.name).join(', ');
  const js = `/**
 * @return {${typeConfig.js}}
 */
function ${functionName}(${jsParams}) {
  // Write your solution here
  return null;
}`;

  // 5. C
  const cParams = params.map(p => `${TYPE_MAP[p.type.replace(/&/g, '').trim()]?.c || 'int*'} ${p.name}`).join(', ');
  const c = `// Solution in C
${typeConfig.c} ${functionName}(${cParams}) {
    // Write your solution here
    ${typeConfig.defRet ? `return ${typeConfig.defRet === '{}' ? '0' : typeConfig.defRet};` : ''}
}`;

  return { cpp, java, python: py, javascript: js, c };
}

module.exports = {
  TYPE_MAP,
  toCamelCase,
  deduceReturnType,
  deduceParameters,
  buildProblemContract,
  generateStarterCode
};
