/**
 * languageRegistry.js
 * Centralized registry and resolver for all supported language adapters.
 */

const cppAdapter = require('./cpp/cppAdapter');
const cAdapter = require('./c/cAdapter');
const javaAdapter = require('./java/javaAdapter');
const pythonAdapter = require('./python/pythonAdapter');
const javascriptAdapter = require('./javascript/javascriptAdapter');

const REGISTRY = {
  cpp: cppAdapter,
  'c++': cppAdapter,
  c: cAdapter,
  java: javaAdapter,
  python: pythonAdapter,
  py: pythonAdapter,
  javascript: javascriptAdapter,
  js: javascriptAdapter
};

function getLanguageAdapter(lang) {
  if (!lang) return REGISTRY.javascript;
  const clean = String(lang).toLowerCase().trim();
  return REGISTRY[clean] || null;
}

function getSupportedLanguages() {
  return [
    { key: 'cpp', name: 'C++', version: cppAdapter.version },
    { key: 'c', name: 'C', version: cAdapter.version },
    { key: 'java', name: 'Java', version: javaAdapter.version },
    { key: 'python', name: 'Python', version: pythonAdapter.version },
    { key: 'javascript', name: 'JavaScript', version: javascriptAdapter.version }
  ];
}

module.exports = {
  getLanguageAdapter,
  getSupportedLanguages,
  REGISTRY
};
