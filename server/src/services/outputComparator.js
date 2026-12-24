/**
 * outputComparator.js
 * High-precision output normalizer and comparator.
 * Handles primitive equality, floating-point delta (1e-6),
 * matrix comparisons, and canonicalized unordered collection matching.
 */

const EPSILON = 1e-6;

/**
 * Checks if a value is numeric (int or float)
 */
function isNumeric(n) {
  return typeof n === 'number' && !isNaN(n);
}

/**
 * Normalizes string by stripping trailing spaces and converting CRLF to LF
 */
function normalizeString(str) {
  if (typeof str !== 'string') return str;
  return str.replace(/\r\n/g, '\n').replace(/[ \t]+$/gm, '').trim();
}

/**
 * Canonicalizes nested arrays for unordered comparison
 * E.g., for Permutations [[1,2],[2,1]] vs [[2,1],[1,2]]
 */
function canonicalizeUnordered(arr) {
  if (!Array.isArray(arr)) return arr;
  const mapped = arr.map(item => {
    if (Array.isArray(item)) {
      return [...item].sort((a, b) => {
        if (typeof a === 'number' && typeof b === 'number') return a - b;
        return JSON.stringify(a).localeCompare(JSON.stringify(b));
      });
    }
    return item;
  });
  return mapped.sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
}

/**
 * Problem-aware comparator
 * @param {any} actual Result produced by user submission
 * @param {any} expected Expected answer from test case / contract
 * @param {object} options Optional flags (e.g. isUnordered, isFloat)
 */
function compareOutputs(actual, expected, options = {}) {
  // 1. Exact primitive null/undefined check
  if (actual === expected) return true;
  if (actual === null || actual === undefined || expected === null || expected === undefined) {
    return actual === expected;
  }

  // 2. Boolean comparison (e.g. true vs 1, or string "true" if parsed)
  if (typeof expected === 'boolean') {
    if (typeof actual === 'boolean') return actual === expected;
    if (typeof actual === 'string') return actual.trim().toLowerCase() === String(expected);
    if (typeof actual === 'number') return (actual !== 0) === expected;
    return false;
  }

  // 3. Floating point comparison
  if (isNumeric(actual) && isNumeric(expected)) {
    if (Number.isInteger(actual) && Number.isInteger(expected)) {
      return actual === expected;
    }
    return Math.abs(actual - expected) <= EPSILON;
  }

  // 4. String comparison
  if (typeof actual === 'string' && typeof expected === 'string') {
    return normalizeString(actual) === normalizeString(expected);
  }

  // 5. Array comparison
  if (Array.isArray(actual) && Array.isArray(expected)) {
    if (actual.length !== expected.length) return false;

    // Check if problem permits unordered elements (e.g. Subsets, Permutations, Anagram groups)
    if (options.isUnordered) {
      const canonActual = canonicalizeUnordered(actual);
      const canonExpected = canonicalizeUnordered(expected);
      return JSON.stringify(canonActual) === JSON.stringify(canonExpected);
    }

    // Ordered array comparison
    for (let i = 0; i < actual.length; i++) {
      if (!compareOutputs(actual[i], expected[i], options)) {
        return false;
      }
    }
    return true;
  }

  // 6. Object / Key-Value map comparison
  if (typeof actual === 'object' && typeof expected === 'object') {
    const actKeys = Object.keys(actual).sort();
    const expKeys = Object.keys(expected).sort();
    if (actKeys.length !== expKeys.length) return false;
    for (let i = 0; i < actKeys.length; i++) {
      const k = actKeys[i];
      if (k !== expKeys[i]) return false;
      if (!compareOutputs(actual[k], expected[k], options)) return false;
    }
    return true;
  }

  // 7. Fallback standard JSON serialization check
  return JSON.stringify(actual) === JSON.stringify(expected);
}

module.exports = {
  compareOutputs,
  normalizeString,
  canonicalizeUnordered,
  EPSILON
};
