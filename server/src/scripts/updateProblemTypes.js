const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../.env') });

function deduceProblemType(problem) {
  const slug = (problem.slug || '').toLowerCase();
  const title = (problem.title || '').toLowerCase();
  const exp = problem.testCases?.[0]?.expected;

  // 1. Explicit double / float patterns
  if (
    (typeof exp === 'number' && !Number.isInteger(exp)) ||
    slug.includes('pow-x-n') ||
    slug.includes('median') ||
    slug.includes('average') ||
    slug.includes('probability') ||
    slug.includes('angle-between') ||
    slug.includes('champagne-tower') ||
    slug.includes('soup-servings') ||
    title.includes('pow(x, n)') ||
    title.includes('median') ||
    title.includes('average') ||
    title.includes('probability')
  ) {
    return { cpp: 'double', java: 'double', c: 'double', py: 'float', defReturn: '0.0' };
  }

  // 2. Explicit char patterns
  if (
    (typeof exp === 'string' && exp.length === 1 && !exp.match(/^[0-9]$/)) ||
    slug.includes('find-the-difference') ||
    slug.includes('extra-character') ||
    slug.includes('find-extra-char')
  ) {
    return { cpp: 'char', java: 'char', c: 'char', py: 'str', defReturn: "' '" };
  }

  // 3. Explicit string patterns
  if (
    (typeof exp === 'string' && exp.length > 1) ||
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
    slug.includes('remove-all-adjacent') ||
    slug.includes('encode-and-decode') ||
    title.includes('excel sheet column title') ||
    title.includes('fraction to recurring') ||
    title.includes('decode string') ||
    title.includes('reverse words') ||
    title.includes('longest common prefix')
  ) {
    return { cpp: 'string', java: 'String', c: 'char*', py: 'str', defReturn: '""' };
  }

  // 4. Explicit boolean patterns
  if (
    typeof exp === 'boolean' ||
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
    slug.includes('is-subsequence') ||
    title.startsWith('valid ') ||
    title.startsWith('is ') ||
    title.startsWith('contains ') ||
    title.startsWith('same ') ||
    title.startsWith('symmetric ') ||
    title.includes('palindrome') ||
    title.includes('power of ')
  ) {
    return { cpp: 'bool', java: 'boolean', c: 'bool', py: 'bool', defReturn: 'false' };
  }

  // 5. Default to int
  return { cpp: 'int', java: 'int', c: 'int', py: 'int', defReturn: '0' };
}

async function fixAllRemaining() {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/codecombat');
  const Problem = mongoose.model('Problem', new mongoose.Schema({}, { strict: false }));

  const allProblems = await Problem.find({});
  let fixedCount = 0;

  for (const p of allProblems) {
    let needsUpdate = false;
    const typeInfo = deduceProblemType(p);
    
    let cppCode = p.starterCode?.cpp || '';
    let javaCode = p.starterCode?.java || '';
    let cCode = p.starterCode?.c || '';
    let functionSignature = p.functionSignature;

    // Replace any auto
    if (cppCode.includes('auto ')) {
      needsUpdate = true;
      // Replace auto with typeInfo.cpp and sanitize function name (remove hyphens)
      cppCode = cppCode.replace(/auto\s+([a-zA-Z0-9_\-]+)\s*\(/g, (match, fnName) => {
        const cleanFn = fnName.replace(/-/g, '_');
        return `${typeInfo.cpp} ${cleanFn}(`;
      });
    }

    if (javaCode.includes('-')) {
      needsUpdate = true;
      javaCode = javaCode.replace(/([a-zA-Z0-9_]+)-([a-zA-Z0-9_]+)/g, '$1_$2');
    }

    if (cCode.includes('-')) {
      needsUpdate = true;
      cCode = cCode.replace(/([a-zA-Z0-9_]+)-([a-zA-Z0-9_]+)/g, '$1_$2');
    }

    if (typeof functionSignature === 'object' && functionSignature !== null) {
      if (functionSignature.returnType === 'auto' || !functionSignature.returnType) {
        needsUpdate = true;
        functionSignature = {
          ...functionSignature,
          name: (functionSignature.name || '').replace(/-/g, '_'),
          returnType: typeInfo.cpp
        };
      } else if (functionSignature.name && functionSignature.name.includes('-')) {
        needsUpdate = true;
        functionSignature = {
          ...functionSignature,
          name: functionSignature.name.replace(/-/g, '_')
        };
      }
    }

    if (needsUpdate) {
      await Problem.updateOne(
        { _id: p._id },
        {
          $set: {
            'starterCode.cpp': cppCode,
            'starterCode.java': javaCode,
            'starterCode.c': cCode,
            functionSignature: functionSignature
          }
        }
      );
      fixedCount++;
    }
  }

  console.log(`Cleaned up ${fixedCount} problems.`);
  process.exit(0);
}

fixAllRemaining().catch(err => {
  console.error(err);
  process.exit(1);
});
