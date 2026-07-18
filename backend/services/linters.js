const { ESLint } = require('eslint');
const { exec } = require('child_process');
const fs = require('fs').promises;
const path = require('path');
const os = require('os');

// Programmatic ESLint configuration for JavaScript and basic TypeScript
async function lintJS(code) {
  try {
    const eslint = new ESLint({
      overrideConfigFile: true, // Skip loading global/local config files
      overrideConfig: [
        {
          languageOptions: {
            ecmaVersion: 'latest',
            sourceType: 'module',
          },
          rules: {
            'no-unused-vars': 'warn',
            'no-undef': 'error',
            'eqeqeq': 'warn',
            'no-empty': 'warn',
            'no-unreachable': 'error',
            'no-constant-condition': 'warn',
            'no-dupe-keys': 'error',
            'no-duplicate-case': 'error',
            'no-debugger': 'warn',
            'no-eval': 'error',
            'semi': ['warn', 'always'],
            'quotes': ['warn', 'single', { 'avoidEscape': true }]
          }
        }
      ]
    });

    const results = await eslint.lintText(code, { filePath: 'temp.js' });
    
    if (results && results[0]) {
      return results[0].messages.map(msg => ({
        line: msg.line || 1,
        column: msg.column || 1,
        ruleId: msg.ruleId || 'syntax',
        severity: msg.severity === 2 ? 'high' : 'medium', // severity: 1 = warning (medium), 2 = error (high)
        message: msg.message,
        suggestion: msg.suggestions && msg.suggestions[0] ? msg.suggestions[0].desc : ''
      }));
    }
    return [];
  } catch (err) {
    console.error('ESLint programmatic execution error:', err);
    return [{
      line: 1,
      column: 1,
      ruleId: 'eslint-internal-error',
      severity: 'medium',
      message: `ESLint execution skipped: ${err.message}`,
      suggestion: 'Check JavaScript code syntax manually.'
    }];
  }
}

// Subprocess pylint configuration for Python
async function lintPython(code) {
  const tempDir = os.tmpdir();
  const tempFile = path.join(tempDir, `temp_review_${Date.now()}.py`);
  
  try {
    // Write code to temporary file
    await fs.writeFile(tempFile, code, 'utf-8');
    
    // Command: pylint <tempFile> --output-format=json
    const command = `pylint "${tempFile}" --output-format=json`;
    
    return new Promise((resolve) => {
      exec(command, async (error, stdout, stderr) => {
        // Cleanup file immediately
        try {
          await fs.unlink(tempFile);
        } catch (cleanupErr) {
          console.error('Failed to cleanup temp python file:', cleanupErr);
        }

        // Pylint exit codes:
        // 0 means no issues. Other exit codes mean issues found or pylint crashed.
        // We parse stdout JSON regardless.
        if (!stdout && error && error.code === 127) {
          // Command not found error
          console.warn('Pylint is not installed on the system.');
          return resolve([{
            line: 1,
            column: 1,
            ruleId: 'pylint-missing',
            severity: 'low',
            message: 'Pylint is not configured in this environment. Python static review bypassed.',
            suggestion: 'Install pylint via pip (pip install pylint) to enable Python static analysis.'
          }]);
        }

        try {
          if (!stdout || stdout.trim() === '') {
            return resolve([]);
          }

          const parsed = JSON.parse(stdout);
          const formatted = parsed.map(msg => {
            // Map pylint types to high/medium/low
            let severity = 'low';
            if (msg.type === 'error' || msg.type === 'fatal') {
              severity = 'high';
            } else if (msg.type === 'warning') {
              severity = 'medium';
            }

            return {
              line: msg.line || 1,
              column: msg.column || 1,
              ruleId: `${msg['message-id']} (${msg.symbol})`,
              severity,
              message: msg.message,
              suggestion: `Pylint rule detail: ${msg.symbol}`
            };
          });
          resolve(formatted);
        } catch (jsonErr) {
          console.error('Failed to parse Pylint output:', jsonErr, 'Raw stdout:', stdout);
          resolve([{
            line: 1,
            column: 1,
            ruleId: 'pylint-parse-error',
            severity: 'low',
            message: 'Failed to process Pylint output.',
            suggestion: 'Make sure Pylint is fully working and returns standard JSON output.'
          }]);
        }
      });
    });
  } catch (err) {
    console.error('Pylint process wrapper error:', err);
    // Cleanup if it failed before running subprocess
    try {
      await fs.unlink(tempFile);
    } catch (_) {}
    return [{
      line: 1,
      column: 1,
      ruleId: 'pylint-internal-error',
      severity: 'medium',
      message: `Pylint execution failed: ${err.message}`
    }];
  }
}

async function runLinter(code, language) {
  const normalizedLang = language ? language.toLowerCase() : 'javascript';
  
  if (['javascript', 'typescript', 'react', 'jsx', 'tsx', 'js', 'ts'].includes(normalizedLang)) {
    return await lintJS(code);
  } else if (['python', 'py'].includes(normalizedLang)) {
    return await lintPython(code);
  } else {
    // For unsupported linter languages, return empty results (will be reviewed by AI)
    return [];
  }
}

module.exports = { runLinter };
