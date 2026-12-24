/**
 * sanitizeInput.js
 * Intelligent XSS and input sanitization middleware.
 * Sanitizes standard text/HTML fields to prevent script injection
 * while strictly preserving raw programming language source code, templates,
 * and test case data payloads.
 */

const EXCLUDED_FIELDS = new Set([
  'code',
  'sourceCode',
  'starterCode',
  'customTestCases',
  'testCases',
  'hiddenTestCases',
  'input',
  'expected',
  'output',
  'results',
  'solution'
]);

function sanitizeString(str) {
  if (typeof str !== 'string') return str;
  // Strip malicious executable script tags and onerror vectors while preserving standard symbols
  return str
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/onload\s*=/gi, '')
    .replace(/onerror\s*=/gi, '');
}

function sanitizeObject(obj, keyName = '') {
  if (obj === null || obj === undefined) return obj;
  if (EXCLUDED_FIELDS.has(keyName)) {
    // Preserve raw code / test case data untouched
    return obj;
  }
  if (typeof obj === 'string') {
    return sanitizeString(obj);
  }
  if (Array.isArray(obj)) {
    return obj.map(item => sanitizeObject(item, keyName));
  }
  if (typeof obj === 'object') {
    const cleaned = {};
    for (const [key, value] of Object.entries(obj)) {
      if (EXCLUDED_FIELDS.has(key)) {
        cleaned[key] = value;
      } else {
        cleaned[key] = sanitizeObject(value, key);
      }
    }
    return cleaned;
  }
  return obj;
}

function sanitizeInputMiddleware(req, res, next) {
  if (req.body) {
    req.body = sanitizeObject(req.body);
  }
  if (req.query) {
    req.query = sanitizeObject(req.query);
  }
  if (req.params) {
    req.params = sanitizeObject(req.params);
  }
  next();
}

module.exports = sanitizeInputMiddleware;
