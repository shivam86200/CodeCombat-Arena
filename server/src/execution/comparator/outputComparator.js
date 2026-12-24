/**
 * outputComparator.js
 * Production-grade output normalizer and comparator.
 * Handles floating-point tolerance (1e-6), whitespace/CRLF trimming,
 * array deep equality, and canonicalized unordered set/permutation matching.
 */

const EPSILON = 1e-6;

function isNumeric(n) {
  return typeof n === 'number' && !isNaN(n);
}

function normalizeString(str) {
  if (typeof str !== 'string') return str;
  return str.replace(/\r\n/g, '\n').replace(/[ \t]+$/gm, '').trim();
}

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

function compareOutputs(actual, expected, options = {}) {
  if (actual === expected) return true;
  if (actual === null || actual === undefined || expected === null || expected === undefined) {
    return actual === expected;
  }

  // Boolean
  if (typeof expected === 'boolean') {
    if (typeof actual === 'boolean') return actual === expected;
    if (typeof actual === 'string') return actual.trim().toLowerCase() === String(expected);
    if (typeof actual === 'number') return (actual !== 0) === expected;
    return false;
  }

  // Numeric / Float
  if (isNumeric(actual) && isNumeric(expected)) {
    if (Number.isInteger(actual) && Number.isInteger(expected)) {
      return actual === expected;
    }
    return Math.abs(actual - expected) <= EPSILON;
  }

  // String
  if (typeof actual === 'string' && typeof expected === 'string') {
    return normalizeString(actual) === normalizeString(expected);
  }

  // Array / Vector
  if (Array.isArray(actual) && Array.isArray(expected)) {
    if (actual.length !== expected.length) return false;

    if (options.isUnordered) {
      const canonActual = canonicalizeUnordered(actual);
      const canonExpected = canonicalizeUnordered(expected);
      return JSON.stringify(canonActual) === JSON.stringify(canonExpected);
    }

    for (let i = 0; i < actual.length; i++) {
      if (!compareOutputs(actual[i], expected[i], options)) {
        return false;
      }
    }
    return true;
  }

  // Object / Map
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

  return JSON.stringify(actual) === JSON.stringify(expected);
}

module.exports = {
  compareOutputs,
  normalizeString,
  canonicalizeUnordered,
  EPSILON
};
