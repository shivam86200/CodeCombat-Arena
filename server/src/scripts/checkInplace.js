const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const Problem = require('../models/Problem');

async function check() {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/codecombat');
  const inPlaceSlugs = ['rotate-image', 'sort-colors', 'move-zeroes', 'next-permutation', 'reverse-string', 'set-matrix-zeroes'];
  const probs = await Problem.find({ slug: { $in: inPlaceSlugs } });
  for (const p of probs) {
    console.log(p.slug, '=> ReturnType:', p.functionSignature?.returnType, '| Expected:', JSON.stringify(p.testCases?.[0]?.expected), '| StarterCode:', p.starterCode?.cpp?.replace(/\n/g, ' '));
  }
  process.exit(0);
}

check().catch(console.error);
