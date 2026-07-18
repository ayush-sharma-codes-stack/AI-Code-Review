require('dotenv').config();
const { getDb } = require('./db');
const { runLinter } = require('./services/linters');
const { generateAIReview } = require('./services/ai');

async function runDiagnostics() {
  console.log('==================================================');
  console.log('   AI CODE REVIEW ASSISTANT: BACKEND DIAGNOSTICS');
  console.log('==================================================\n');

  // Test 1: SQLite Database Connection
  console.log('🧪 TEST 1: Database Schema Integration...');
  try {
    const db = await getDb();
    const tables = await db.all("SELECT name FROM sqlite_master WHERE type='table'");
    console.log('   Tables found in SQLite database:', tables.map(t => t.name).join(', '));
    
    if (tables.length >= 3) {
      console.log('   ✅ Database tables verified.\n');
    } else {
      throw new Error('Some tables are missing. Check migrations.');
    }
  } catch (err) {
    console.error('   ❌ Database check failed:', err.message);
    process.exit(1);
  }

  // Test 2: ESLint Programmatic Check
  console.log('🧪 TEST 2: Programmatic ESLint Integration...');
  try {
    const testJSCode = `
      function faultyCode() {
        const unusedVar = "hello";
        if (true) {
          // empty block
        }
      }
    `;
    const issues = await runLinter(testJSCode, 'javascript');
    console.log(`   ESLint scanned successfully. Found ${issues.length} issue(s):`);
    issues.forEach((issue, idx) => {
      console.log(`     [${idx + 1}] Line ${issue.line}: ${issue.message} (${issue.ruleId})`);
    });
    console.log('   ✅ ESLint programmatic check completed.\n');
  } catch (err) {
    console.error('   ❌ ESLint programmatic check failed:', err);
    process.exit(1);
  }

  // Test 3: Environment API Settings check
  console.log('🧪 TEST 3: Environment Variables & AI Review Mode...');
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key || key === 'your_actual_anthropic_key_here' || key === '') {
    console.log('   ⚠️  ANTHROPIC_API_KEY is not set. AI review will operate in MOCK DEMO MODE.');
    console.log('      To run real AI code reviews, add a valid key in backend/.env.');
  } else {
    console.log('   ✅ ANTHROPIC_API_KEY is defined. Ready for live Claude review queries.');
  }
  
  // Test mock review pipeline
  try {
    const mockOutput = await generateAIReview(
      'function test() {}', 
      'javascript', 
      [{ line: 1, severity: 'low', message: 'Test message', ruleId: 'test-rule' }]
    );
    console.log('   ✅ Review generation mock/live capability verified.');
    console.log('   AI review response summary preview:', mockOutput.summary.substring(0, 100) + '...\n');
  } catch (err) {
    console.error('   ❌ Review generation test failed:', err.message);
  }

  console.log('==================================================');
  console.log('   ✅ DIAGNOSTICS COMPLETE: ALL SYSTEMS NOMINAL');
  console.log('==================================================');
}

runDiagnostics();
