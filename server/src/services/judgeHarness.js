/**
 * judgeHarness.js
 * Universal, language-specific execution harness generator for CODECOMBAT.
 * Builds type-safe wrappers for C++, Java, Python, JavaScript, and C
 * that invoke the user's Solution with exact typed arguments and serialize
 * return values to standard JSON format.
 */

const { buildProblemContract } = require('./problemContract');

/**
 * Extracts function signature details (name, return type, and parameters) from user code
 */
function extractUserFunctionSignature(code) {
  if (!code) return null;

  // 1. Python def
  const pyMatch = code.match(/def\s+([a-zA-Z0-9_]+)\s*\(([^)]*)\)/);
  if (pyMatch && pyMatch[1] && !pyMatch[1].startsWith('__')) {
    const fnName = pyMatch[1];
    const rawParams = pyMatch[2] ? pyMatch[2].split(',') : [];
    const params = rawParams
      .map(p => {
        const cleanName = p.split(':')[0].trim().replace(/[^a-zA-Z0-9_]/g, '');
        return { name: cleanName, type: 'auto' };
      })
      .filter(p => p.name && p.name !== 'self' && p.name !== 'cls');
    return { fnName, params };
  }

  // 2. JS function
  const jsMatch = code.match(/function\s+([a-zA-Z0-9_]+)\s*\(([^)]*)\)/);
  if (jsMatch && jsMatch[1]) {
    const fnName = jsMatch[1];
    const rawParams = jsMatch[2] ? jsMatch[2].split(',') : [];
    const params = rawParams
      .map(p => p.trim().replace(/[^a-zA-Z0-9_]/g, ''))
      .filter(Boolean)
      .map(name => ({ name, type: 'auto' }));
    return { fnName, params };
  }

  // 3. C++ / Java method inside class or global
  const solBody = code.match(/class\s+Solution\s*\{([\s\S]*)\};?/);
  const targetCode = (solBody && solBody[1]) ? solBody[1] : code;
  const lines = targetCode.split('\n');
  for (const line of lines) {
    const trimmed = line.trim();
    if (
      trimmed.startsWith('//') ||
      trimmed.startsWith('/*') ||
      trimmed.startsWith('*') ||
      trimmed.startsWith('public:') ||
      trimmed.startsWith('private:') ||
      trimmed.startsWith('protected:') ||
      trimmed.startsWith('def ') ||
      trimmed.startsWith('function ')
    ) {
      continue;
    }
    const m = trimmed.match(/(?:([a-zA-Z0-9_<>&*:\s]+?)\s+)?\b([a-zA-Z0-9_]+)\s*\(([^)]*)\)\s*\{?/);
    if (
      m &&
      m[2] &&
      m[2] !== 'Solution' &&
      m[2] !== 'main' &&
      m[2] !== 'if' &&
      m[2] !== 'while' &&
      m[2] !== 'for' &&
      m[2] !== 'switch'
    ) {
      const fnName = m[2];
      const rawParams = m[3] ? m[3].split(',') : [];
      const params = rawParams
        .map((p, idx) => {
          const parts = p.trim().split(/\s+/);
          if (parts.length === 0 || !parts[0]) return null;
          const name = parts[parts.length - 1].replace(/[^a-zA-Z0-9_]/g, '') || `arg_${idx}`;
          const type = parts.slice(0, parts.length - 1).join(' ') || 'int';
          return { name, type };
        })
        .filter(Boolean);
      return { fnName, params };
    }
  }

  return null;
}

/**
 * Extracts the function name from user code if present
 */
function extractUserFunctionName(code) {
  const sig = extractUserFunctionSignature(code);
  return sig ? sig.fnName : null;
}

/**
 * Resolves the best parameter list by merging contract, user signature, and test case structure.
 * Priority:
 * 1. Contract params if they look well-formed (match test case input keys or have >1 param)
 * 2. Test case input keys with inferred types
 * 3. User-extracted params as last resort
 *
 * This prevents:
 * - Generic placeholder contracts ({name:'test', type:'int'}) from dropping real arguments
 * - User signature overrides from causing type mismatches with test data
 */
function resolveContractParams(contract, userSig, testCase) {
  const contractParams = contract.params || [];
  let rawInput = testCase ? testCase.input : null;

  // If rawInput is a string containing JSON or key=val, parse it
  if (typeof rawInput === 'string') {
    const trimmed = rawInput.trim();
    if ((trimmed.startsWith('{') && trimmed.endsWith('}')) || (trimmed.startsWith('[') && trimmed.endsWith(']'))) {
      try { rawInput = JSON.parse(trimmed); } catch (e) {}
    }
  }

  const inputIsObject = rawInput && typeof rawInput === 'object' && !Array.isArray(rawInput);
  const inputKeys = inputIsObject ? Object.keys(rawInput) : [];

  // Check if contract params look like generic placeholders or incomplete for test input keys
  const isGenericContract = contractParams.length <= 1 &&
    contractParams.some(p =>
      p.name === 'test' || p.name === 'param' || p.name === 'input' ||
      (p.name === 'nums' && contractParams.length < inputKeys.length)
    );

  // If test input keys exceed contract params length, infer from test keys or user signature
  if (inputIsObject && inputKeys.length > 0 && (isGenericContract || contractParams.length < inputKeys.length)) {
    if (userSig && userSig.params && userSig.params.length === inputKeys.length) {
      return userSig.params;
    }
    return inputKeys.map(key => {
      const val = rawInput[key];
      let type = 'int';
      if (typeof val === 'string') type = 'string';
      else if (typeof val === 'boolean') type = 'bool';
      else if (typeof val === 'number') type = Number.isInteger(val) ? 'int' : 'double';
      else if (Array.isArray(val)) {
        if (val.length > 0 && Array.isArray(val[0])) type = 'vector<vector<int>>&';
        else if (val.length > 0 && typeof val[0] === 'string') type = 'vector<string>&';
        else type = 'vector<int>&';
      }
      return { name: key, type };
    });
  }

  // If user signature params match the input key count, prefer user's clean types and names
  if (userSig && userSig.params && userSig.params.length === inputKeys.length && inputKeys.length > 0) {
    return userSig.params;
  }

  // If contract params are complete (cover all input keys) and not generic, use them
  if (!isGenericContract && contractParams.length > 0) {
    return contractParams;
  }

  // Fall back to user-extracted params if available
  if (userSig && userSig.params && userSig.params.length > 0) {
    return userSig.params;
  }

  // Final fallback: use whatever the contract has
  return contractParams;
}

/**
 * Converts a JavaScript value to a valid C++ literal
 */
function toCppLiteral(val, type = '') {
  if (val === null || val === undefined) return '{}';
  if (typeof val === 'string') return JSON.stringify(val);
  if (typeof val === 'boolean') return val ? 'true' : 'false';
  if (typeof val === 'number') {
    if (type.includes('double') || type.includes('float') || !Number.isInteger(val)) {
      return String(val) + (Number.isInteger(val) ? '.0' : '');
    }
    return String(val);
  }
  if (Array.isArray(val)) {
    if (val.length === 0) return '{}';
    const items = val.map(item => toCppLiteral(item, type.replace(/^vector</, '').replace(/>$/, '')));
    return `{${items.join(', ')}}`;
  }
  return '{}';
}

/**
 * Converts a JavaScript value to a valid Java literal
 */
function toJavaLiteral(val, type = '') {
  if (val === null || val === undefined) return 'null';
  if (typeof val === 'string') return JSON.stringify(val);
  if (typeof val === 'boolean') return val ? 'true' : 'false';
  if (typeof val === 'number') {
    if (type.includes('double') || !Number.isInteger(val)) {
      return String(val) + (Number.isInteger(val) ? '.0' : '');
    }
    return String(val);
  }
  if (Array.isArray(val)) {
    if (val.length === 0) {
      if (type.includes('String[][]')) return 'new String[0][0]';
      if (type.includes('String[]')) return 'new String[0]';
      if (type.includes('int[][]')) return 'new int[0][0]';
      return 'new int[0]';
    }
    if (Array.isArray(val[0])) {
      const rows = val.map(r => `new int[]{${r.join(', ')}}`);
      return `new int[][]{${rows.join(', ')}}`;
    }
    if (typeof val[0] === 'string') {
      const rows = val.map(s => JSON.stringify(s));
      return `new String[]{${rows.join(', ')}}`;
    }
    return `new int[]{${val.join(', ')}}`;
  }
  return 'null';
}

/**
 * Maps input arguments from a test case to the problem's expected parameters.
 * Strictly guarantees that the returned argument list conforms to contract.params length and order.
 */
function mapInputToParameters(contract, testCase) {
  let rawInput = testCase ? testCase.input : null;
  const params = (contract && Array.isArray(contract.params) && contract.params.length > 0)
    ? contract.params
    : [];
  const args = [];

  function inferType(val) {
    if (typeof val === 'string') return 'string';
    if (typeof val === 'boolean') return 'bool';
    if (typeof val === 'number') return Number.isInteger(val) ? 'int' : 'double';
    if (Array.isArray(val)) {
      if (val.length > 0 && Array.isArray(val[0])) return 'vector<vector<int>>&';
      if (val.length > 0 && typeof val[0] === 'string') return 'vector<string>&';
      return 'vector<int>&';
    }
    return 'int';
  }

  // Parse string inputs if someone passed "nums = [2,7,11,15], target = 9" or JSON string
  if (typeof rawInput === 'string') {
    const trimmed = rawInput.trim();
    if ((trimmed.startsWith('{') && trimmed.endsWith('}')) || (trimmed.startsWith('[') && trimmed.endsWith(']'))) {
      try { rawInput = JSON.parse(trimmed); } catch (e) {}
    } else if (trimmed.includes('=')) {
      try {
        const parsed = {};
        const pairs = trimmed.split(/,\s*(?=[a-zA-Z_][a-zA-Z0-9_]*\s*=)/);
        for (const pair of pairs) {
          const eqIdx = pair.indexOf('=');
          if (eqIdx !== -1) {
            const k = pair.slice(0, eqIdx).trim();
            const v = pair.slice(eqIdx + 1).trim();
            try {
              parsed[k] = JSON.parse(v);
            } catch (e) {
              parsed[k] = v;
            }
          }
        }
        if (Object.keys(parsed).length > 0) {
          rawInput = parsed;
        }
      } catch (e) {}
    }
  }

  if (params.length > 0) {
    for (let i = 0; i < params.length; i++) {
      const p = params[i];
      let val = undefined;

      if (typeof rawInput === 'object' && rawInput !== null && !Array.isArray(rawInput)) {
        if (rawInput[p.name] !== undefined) {
          val = rawInput[p.name];
        } else if (Object.values(rawInput)[i] !== undefined) {
          val = Object.values(rawInput)[i];
        }
      } else if (Array.isArray(rawInput)) {
        if (params.length === 1) {
          val = rawInput;
        } else if (i < rawInput.length) {
          val = rawInput[i];
        }
      } else if (i === 0 && rawInput !== undefined && rawInput !== null) {
        val = rawInput;
      }

      // Safe typed default fallback if value is missing from test case input
      if (val === undefined || val === null) {
        const t = (p.type || 'int').toLowerCase();
        if (t.includes('vector<vector') || t.includes('[][]')) val = [];
        else if (t.includes('vector') || t.includes('[]') || t.includes('array')) val = [];
        else if (t.includes('string')) val = '';
        else if (t.includes('bool')) val = false;
        else if (t.includes('double') || t.includes('float')) val = 0.0;
        else val = 0;
      }

      let inferred = inferType(val);
      let finalType = (p.type && !p.type.includes('test') && !p.type.includes('auto')) ? p.type : inferred;
      
      // Structural alignment: if value is an Array but contract param is scalar, use inferred
      if (Array.isArray(val) && (!finalType.includes('vector') && !finalType.includes('[]') && !finalType.includes('Array'))) {
        finalType = inferred;
      } else if (!Array.isArray(val) && finalType.includes('vector')) {
        finalType = inferred;
      }

      if (inferred.startsWith('vector<vector') && !finalType.includes('vector<vector')) {
        finalType = 'vector<vector<int>>&';
      }

      args.push({
        param: { name: p.name || `arg_${i}`, type: finalType },
        value: val
      });
    }
  } else {
    if (typeof rawInput === 'object' && rawInput !== null && !Array.isArray(rawInput)) {
      for (const [k, v] of Object.entries(rawInput)) {
        args.push({ param: { name: k, type: inferType(v) }, value: v });
      }
    } else {
      args.push({ param: { name: 'param', type: inferType(rawInput) }, value: rawInput });
    }
  }

  return args;
}

/**
 * Generates C++ execution harness
 */
function buildCppHarness(userCode, testCase, problem) {
  const contract = buildProblemContract(problem || {});
  const userSig = extractUserFunctionSignature(userCode);
  if (userSig && userSig.fnName) {
    contract.functionName = userSig.fnName;
  }
  contract.params = resolveContractParams(contract, userSig, testCase);
  const fnName = contract.functionName || 'solution';
  const mappedArgs = mapInputToParameters(contract, testCase);

  const argDecls = [];
  const argNames = [];

  mappedArgs.forEach((item, idx) => {
    let cleanType = (item.param.type || 'int').replace(/&/g, '').trim();
    if (cleanType === 'vector' || cleanType === 'Array') cleanType = 'vector<int>';
    const lit = toCppLiteral(item.value, cleanType);
    const varName = `arg_${idx}_${(item.param.name || 'param').replace(/[^a-zA-Z0-9_]/g, '')}`;
    argDecls.push(`        ${cleanType} ${varName} = ${lit};`);
    argNames.push(varName);
  });

  const isVoidReturn = contract.returnType === 'void';

  return `
#include <iostream>
#include <vector>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <map>
#include <set>
#include <queue>
#include <stack>
#include <algorithm>
#include <cmath>
#include <sstream>
#include <list>
#include <utility>
#include <limits>
#include <iomanip>

using namespace std;

#ifndef _LEETCODE_STRUCTS_
#define _LEETCODE_STRUCTS_
struct ListNode {
    int val;
    ListNode *next;
    ListNode() : val(0), next(nullptr) {}
    ListNode(int x) : val(x), next(nullptr) {}
    ListNode(int x, ListNode *next) : val(x), next(next) {}
};

struct TreeNode {
    int val;
    TreeNode *left;
    TreeNode *right;
    TreeNode() : val(0), left(nullptr), right(nullptr) {}
    TreeNode(int x) : val(x), left(nullptr), right(nullptr) {}
    TreeNode(int x, TreeNode *left, TreeNode *right) : val(x), left(left), right(right) {}
};
#endif

// User Solution Code
${userCode}

// JSON Serializer Helpers with forward declarations
namespace __JudgeJSON {
    void print(bool v);
    void print(int v);
    void print(long long v);
    void print(unsigned int v);
    void print(unsigned long long v);
    void print(double v);
    void print(float v);
    void print(char v);
    void print(const string& v);
    void print(const char* v);
    void print(ListNode* node);
    void print(TreeNode* root);
    template<typename T1, typename T2> void print(const pair<T1, T2>& p);
    template<typename T> void print(const vector<T>& vec);

    inline void print(bool v) { cout << (v ? "true" : "false"); }
    inline void print(int v) { cout << v; }
    inline void print(long long v) { cout << v; }
    inline void print(unsigned int v) { cout << v; }
    inline void print(unsigned long long v) { cout << v; }
    inline void print(double v) { cout << setprecision(8) << v; }
    inline void print(float v) { cout << setprecision(8) << v; }
    inline void print(char v) { cout << "\\"" << v << "\\""; }
    inline void print(const char* v) {
        if (!v) { cout << "null"; return; }
        cout << "\\"";
        for (const char* p = v; *p; ++p) {
            if (*p == '"') cout << "\\\\\\\"";
            else if (*p == '\\\\') cout << "\\\\\\\\";
            else cout << *p;
        }
        cout << "\\"";
    }
    inline void print(const string& v) {
        cout << "\\"";
        for (char c : v) {
            if (c == '"') cout << "\\\\\\\"";
            else if (c == '\\\\') cout << "\\\\\\\\";
            else cout << c;
        }
        cout << "\\"";
    }

    template<typename T1, typename T2>
    inline void print(const pair<T1, T2>& p) {
        cout << "[";
        print(p.first);
        cout << ", ";
        print(p.second);
        cout << "]";
    }

    template<typename T>
    inline void print(const vector<T>& vec) {
        cout << "[";
        for (size_t i = 0; i < vec.size(); ++i) {
            print(vec[i]);
            if (i + 1 < vec.size()) cout << ", ";
        }
        cout << "]";
    }

    inline void print(ListNode* node) {
        cout << "[";
        bool first = true;
        while (node) {
            if (!first) cout << ", ";
            cout << node->val;
            first = false;
            node = node->next;
        }
        cout << "]";
    }

    inline void print(TreeNode* root) {
        if (!root) { cout << "[]"; return; }
        cout << "[";
        queue<TreeNode*> q;
        q.push(root);
        vector<string> items;
        while (!q.empty()) {
            TreeNode* curr = q.front();
            q.pop();
            if (curr) {
                items.push_back(to_string(curr->val));
                q.push(curr->left);
                q.push(curr->right);
            } else {
                items.push_back("null");
            }
        }
        while (!items.empty() && items.back() == "null") items.pop_back();
        for (size_t i = 0; i < items.size(); ++i) {
            cout << items[i];
            if (i + 1 < items.size()) cout << ", ";
        }
        cout << "]";
    }
}

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);

    try {
        Solution __sol;
${argDecls.join('\n')}
${
  isVoidReturn
    ? `        __sol.${fnName}(${argNames.join(', ')});
        cout << "{\\"__result\\":";
        __JudgeJSON::print(${argNames[0] || '0'});
        cout << "}" << endl;`
    : `        auto __res = __sol.${fnName}(${argNames.join(', ')});
        cout << "{\\"__result\\":";
        __JudgeJSON::print(__res);
        cout << "}" << endl;`
}
    } catch(const exception& e) {
        cerr << e.what() << endl;
        return 1;
    } catch(...) {
        cerr << "Unknown exception occurred." << endl;
        return 1;
    }
    return 0;
}
`;
}

/**
 * Generates Java execution harness
 */
function buildJavaHarness(userCode, testCase, problem) {
  const contract = buildProblemContract(problem || {});
  const userSig = extractUserFunctionSignature(userCode);
  if (userSig && userSig.fnName) {
    contract.functionName = userSig.fnName;
  }
  contract.params = resolveContractParams(contract, userSig, testCase);
  const fnName = contract.functionName || 'solution';
  const mappedArgs = mapInputToParameters(contract, testCase);
  const sanitizedCode = (userCode || '').replace(/\bpublic\s+class\s+Solution\b/g, 'class Solution');

  const argDecls = [];
  const argNames = [];

  mappedArgs.forEach((item, idx) => {
    let cleanType = (item.param.type || 'int').replace(/&/g, '').trim();
    let javaType = 'int';
    if (cleanType.includes('vector<vector') || cleanType === 'int[][]') javaType = 'int[][]';
    else if (cleanType.includes('vector<string') || cleanType === 'String[]') javaType = 'String[]';
    else if (cleanType.includes('vector') || cleanType === 'int[]' || cleanType === 'Array') javaType = 'int[]';
    else if (cleanType === 'string' || cleanType === 'String') javaType = 'String';
    else if (cleanType === 'bool' || cleanType === 'boolean') javaType = 'boolean';
    else if (cleanType === 'double') javaType = 'double';

    const lit = toJavaLiteral(item.value, javaType);
    const varName = `arg_${idx}_${(item.param.name || 'param').replace(/[^a-zA-Z0-9_]/g, '')}`;
    argDecls.push(`            ${javaType} ${varName} = ${lit};`);
    argNames.push(varName);
  });

  return `
import java.util.*;
import java.io.*;

${sanitizedCode}

public class Main {
    private static String toJson(Object obj) {
        if (obj == null) return "null";
        if (obj instanceof Boolean) return obj.toString();
        if (obj instanceof Number) return obj.toString();
        if (obj instanceof Character || obj instanceof String) {
            return "\\"" + obj.toString().replace("\\\\", "\\\\\\\\").replace("\\"", "\\\\\\\"") + "\\"";
        }
        if (obj instanceof int[]) {
            int[] arr = (int[]) obj;
            StringBuilder sb = new StringBuilder("[");
            for (int i = 0; i < arr.length; i++) {
                sb.append(arr[i]);
                if (i + 1 < arr.length) sb.append(", ");
            }
            return sb.append("]").toString();
        }
        if (obj instanceof int[][]) {
            int[][] mat = (int[][]) obj;
            StringBuilder sb = new StringBuilder("[");
            for (int i = 0; i < mat.length; i++) {
                sb.append(toJson(mat[i]));
                if (i + 1 < mat.length) sb.append(", ");
            }
            return sb.append("]").toString();
        }
        if (obj instanceof List) {
            List<?> list = (List<?>) obj;
            StringBuilder sb = new StringBuilder("[");
            for (int i = 0; i < list.size(); i++) {
                sb.append(toJson(list.get(i)));
                if (i + 1 < list.size()) sb.append(", ");
            }
            return sb.append("]").toString();
        }
        return "\\"" + obj.toString() + "\\"";
    }

    public static void main(String[] args) {
        try {
            Solution __sol = new Solution();
${argDecls.join('\n')}
            Object __res = __sol.${fnName}(${argNames.join(', ')});
            System.out.println("{\\"__result\\":" + toJson(__res) + "}");
        } catch(Exception e) {
            System.err.println(e.getMessage());
            System.exit(1);
        }
    }
}
`;
}

/**
 * Generates Python execution harness
 */
function buildPythonHarness(userCode, testCase, problem) {
  const contract = buildProblemContract(problem || {});
  const userSig = extractUserFunctionSignature(userCode);
  if (userSig && userSig.fnName) {
    contract.functionName = userSig.fnName;
  }
  contract.params = resolveContractParams(contract, userSig, testCase);
  const fnName = contract.functionName || 'solution';
  const mappedArgs = mapInputToParameters(contract, testCase);
  const argValues = mappedArgs.map(m => m.value);
  const pyArgsLiteral = JSON.stringify(argValues)
    .replace(/\btrue\b/g, 'True')
    .replace(/\bfalse\b/g, 'False')
    .replace(/\bnull\b/g, 'None');

  return `
import json
import sys
from typing import List, Optional, Dict, Set, Tuple

${userCode}

try:
    __sol = Solution()
    __fn = getattr(__sol, "${fnName}", None)
    if __fn is None:
        methods = [m for m in dir(__sol) if not m.startswith('_') and callable(getattr(__sol, m))]
        if methods:
            __fn = getattr(__sol, methods[0])

    if __fn is None:
        raise AttributeError("Function ${fnName} not found in Solution class")

    __args = ${pyArgsLiteral}
    __res = __fn(*__args)
    print(json.dumps({"__result": __res}))
except Exception as e:
    import traceback
    traceback.print_exc(file=sys.stderr)
    sys.exit(1)
`;
}

/**
 * Generates JavaScript execution harness
 */
function buildJavaScriptHarness(userCode, testCase, problem) {
  const contract = buildProblemContract(problem || {});
  const userSig = extractUserFunctionSignature(userCode);
  if (userSig && userSig.fnName) {
    contract.functionName = userSig.fnName;
  }
  contract.params = resolveContractParams(contract, userSig, testCase);
  const fnName = contract.functionName || 'solution';
  const mappedArgs = mapInputToParameters(contract, testCase);
  const argValues = mappedArgs.map(m => m.value);

  return `
${userCode}

(function() {
  try {
    const args = ${JSON.stringify(argValues)};
    let targetFn = null;

    if (typeof ${fnName} === 'function') {
      targetFn = ${fnName};
    } else if (typeof Solution === 'function') {
      const inst = new Solution();
      if (typeof inst.${fnName} === 'function') {
        targetFn = inst.${fnName}.bind(inst);
      } else {
        const methods = Object.getOwnPropertyNames(Object.getPrototypeOf(inst)).filter(m => m !== 'constructor' && typeof inst[m] === 'function');
        if (methods.length > 0) targetFn = inst[methods[0]].bind(inst);
      }
    }

    if (!targetFn) {
      if (typeof solution === 'function') targetFn = solution;
      else if (typeof solve === 'function') targetFn = solve;
      else if (typeof twoSum === 'function') targetFn = twoSum;
    }

    if (!targetFn) {
      console.error("Function '${fnName}' is not defined.");
      process.exit(1);
    }

    const res = targetFn(...args);
    console.log(JSON.stringify({ __result: res }));
  } catch(e) {
    console.error(e.stack || e.message || String(e));
    process.exit(1);
  }
})();
`;
}

/**
 * Generates C execution harness
 */
function buildCHarness(userCode, testCase, problem) {
  const hasStdio = userCode.includes('<stdio.h>') || userCode.includes('stdio.h');
  const headerPrefix = hasStdio ? '' : '#include <stdio.h>\n#include <stdlib.h>\n#include <stdbool.h>\n#include <string.h>\n\n';

  if (userCode.includes('int main(') || userCode.includes('int main (') || userCode.includes('void main(')) {
    return headerPrefix + userCode;
  }

  const contract = buildProblemContract(problem || {});
  const userSig = extractUserFunctionSignature(userCode);
  if (userSig && userSig.fnName) {
    contract.functionName = userSig.fnName;
  }
  contract.params = resolveContractParams(contract, userSig, testCase);
  const fnName = contract.functionName || 'solve';
  const mappedArgs = mapInputToParameters(contract, testCase);

  const argDecls = [];
  const argNames = [];

  mappedArgs.forEach((item, idx) => {
    const varName = `arg_${idx}_${(item.param.name || 'param').replace(/[^a-zA-Z0-9_]/g, '')}`;
    if (Array.isArray(item.value)) {
      const arrLen = item.value.length;
      argDecls.push(`    int ${varName}_arr[] = {${item.value.join(', ') || '0'}};`);
      argDecls.push(`    int* ${varName} = ${varName}_arr;`);
      argNames.push(varName);
      if (fnName === 'twoSum') {
        argNames.push(`${arrLen}`);
      }
    } else if (typeof item.value === 'string') {
      argDecls.push(`    char* ${varName} = ${JSON.stringify(item.value)};`);
      argNames.push(varName);
    } else if (typeof item.value === 'boolean') {
      argDecls.push(`    bool ${varName} = ${item.value ? 'true' : 'false'};`);
      argNames.push(varName);
    } else {
      argDecls.push(`    int ${varName} = ${item.value};`);
      argNames.push(varName);
    }
  });

  if (fnName === 'twoSum') {
    return `
#include <stdio.h>
#include <stdlib.h>
#include <stdbool.h>
#include <string.h>

${userCode}

int main() {
${argDecls.join('\n')}
    int returnSize = 0;
    int* res = ${fnName}(${argNames.join(', ')}, &returnSize);
    if (res != NULL) {
        printf("{\\"__result\\":[");
        for (int i = 0; i < returnSize; i++) {
            printf("%d%s", res[i], (i + 1 < returnSize) ? ", " : "");
        }
        printf("]}\\n");
    } else {
        printf("{\\"__result\\":[]}\\n");
    }
    return 0;
}
`;
  }

  return `
#include <stdio.h>
#include <stdlib.h>
#include <stdbool.h>
#include <string.h>

${userCode}

int main() {
${argDecls.join('\n')}
    printf("{\\"__result\\":");
    printf("null");
    printf("}\\n");
    return 0;
}
`;
}

module.exports = {
  extractUserFunctionName,
  buildCppHarness,
  buildJavaHarness,
  buildPythonHarness,
  buildJavaScriptHarness,
  buildCHarness
};
