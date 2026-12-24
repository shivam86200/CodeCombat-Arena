const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const Problem = require('../models/Problem');

async function auditBareVectors() {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/codecombat');
  const allProblems = await Problem.find({});
  console.log(`Auditing ${allProblems.length} problems for bare 'vector' occurrences...`);

  let sigBareCount = 0;
  let starterBareCount = 0;
  const affectedSlugs = [];

  for (const p of allProblems) {
    let affected = false;

    // Check functionSignature
    const sigStr = JSON.stringify(p.functionSignature || '');
    if (/\bvector\b(?!\s*<)/.test(sigStr)) {
      sigBareCount++;
      affected = true;
    }

    // Check starterCode.cpp
    const cppCode = p.starterCode?.cpp || '';
    // Ignore #include <vector>
    const codeWithoutInclude = cppCode.replace(/#include\s*<vector>/g, '');
    if (/\bvector\b(?!\s*<)/.test(codeWithoutInclude)) {
      starterBareCount++;
      affected = true;
    }

    if (affected) {
      affectedSlugs.push({
        slug: p.slug,
        title: p.title,
        sig: p.functionSignature,
        cpp: cppCode.replace(/\n/g, ' ')
      });
    }
  }

  console.log(`Problems with bare 'vector' in functionSignature: ${sigBareCount}`);
  console.log(`Problems with bare 'vector' in starterCode.cpp: ${starterBareCount}`);
  console.log(`Total affected problems: ${affectedSlugs.length}`);

  if (affectedSlugs.length > 0) {
    console.log('\nSample affected problems (first 5):');
    console.log(JSON.stringify(affectedSlugs.slice(0, 5), null, 2));
  }

  process.exit(0);
}

auditBareVectors().catch(console.error);
