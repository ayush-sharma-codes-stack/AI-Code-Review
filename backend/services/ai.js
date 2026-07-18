const { Anthropic } = require('@anthropic-ai/sdk');

// Helper to provide realistic mock reviews when API key is missing
function getMockReview(code, language, linterOutput) {
  const lineCount = code.split('\n').length;
  
  return {
    summary: "⚠️ [DEMO MODE] Anthropic API Key is missing. This is a simulated code review. Please add `ANTHROPIC_API_KEY` in the `backend/.env` file to activate real reviews with Claude 3.5.",
    complexity_notes: `Detected ${lineCount} lines of code. The code structure appears to have standard modularity. No deep recursion detected in this static preview.`,
    generated_documentation: `/**\n * Review Assistant Simulated Documentation\n * Language: ${language || 'Detected'}\n * Code Length: ${lineCount} lines\n */`,
    issues: [
      {
        type: "Performance",
        severity: "medium",
        line: 1,
        message: "This is a demonstration warning. To see real AI reviews, please configure your ANTHROPIC_API_KEY.",
        suggestion: "Create a .env file in the backend/ directory and add: ANTHROPIC_API_KEY=your_actual_anthropic_key"
      },
      ...linterOutput.map(lint => ({
        type: "Style/Linter",
        severity: lint.severity,
        line: lint.line,
        message: `Linter found: ${lint.message} (${lint.ruleId})`,
        suggestion: lint.suggestion || "Fix this warning according to coding guidelines."
      }))
    ]
  };
}

async function generateAIReview(code, language, linterOutput) {
  const apiKey = process.env.ANTHROPIC_API_KEY;

  if (!apiKey || apiKey === 'your_actual_anthropic_key_here' || apiKey === '') {
    console.warn('Anthropic API key is not configured. Falling back to Mock Review.');
    return getMockReview(code, language, linterOutput);
  }

  const anthropic = new Anthropic({
    apiKey: apiKey,
  });

  const prompt = `
You are an expert code review agent. Analyze the following code snippet and its corresponding static analysis linter outputs.

Code Language: ${language}

--- CODE START ---
${code}
--- CODE END ---

--- LINTER LOGS ---
${JSON.stringify(linterOutput, null, 2)}
--- LINTER LOGS END ---

Please run a comprehensive review of this code. Identify bugs, security vulnerabilities, code smells, complexity issues, and style problems. Combine details from the linter logs and your own deep analysis.

You MUST respond with a single, raw JSON object. Do NOT wrap it in markdown code blocks (\`\`\`json ... \`\`\`), do NOT include introductory or concluding text. It must be directly parseable by JSON.parse() in Javascript.

The JSON schema must be:
{
  "summary": "Overall code quality summary and major findings.",
  "complexity_notes": "Detailed analysis of time/space complexity, cognitive load, and ways to simplify the code structure.",
  "generated_documentation": "A complete, beautifully formatted documentation header/block (like JSDoc or Python Docstring) suitable for the provided code.",
  "issues": [
    {
      "type": "Bug" | "Security" | "Code Smell" | "Performance" | "Style",
      "severity": "low" | "medium" | "high",
      "line": 12, // 1-indexed integer line number. Must be an actual line number in the code. If it's a general issue, use 1.
      "message": "Detailed explanation of the issue.",
      "suggestion": "Clear, actionable suggested fix or rewritten code snippet."
    }
  ]
}
`;

  try {
    const response = await anthropic.messages.create({
      model: process.env.ANTHROPIC_MODEL || 'claude-3-5-sonnet-20241022',
      max_tokens: 4000,
      temperature: 0.2,
      system: "You are an automated code review AI that output results ONLY in strict JSON format. You do not talk, you only return JSON.",
      messages: [
        {
          role: 'user',
          content: prompt
        }
      ]
    });

    const contentText = response.content[0].text.trim();
    
    // Clean up potential markdown formatting if the model slipped up
    let cleanJsonStr = contentText;
    if (cleanJsonStr.startsWith('```json')) {
      cleanJsonStr = cleanJsonStr.substring(7);
    } else if (cleanJsonStr.startsWith('```')) {
      cleanJsonStr = cleanJsonStr.substring(3);
    }
    if (cleanJsonStr.endsWith('```')) {
      cleanJsonStr = cleanJsonStr.substring(0, cleanJsonStr.length - 3);
    }
    cleanJsonStr = cleanJsonStr.trim();

    try {
      const parsedReview = JSON.parse(cleanJsonStr);
      return parsedReview;
    } catch (parseError) {
      console.error('Failed to parse AI JSON response. Raw text was:', contentText);
      throw new Error('AI returned non-JSON review feedback. Please try again.');
    }

  } catch (error) {
    console.error('Claude API call failed:', error);
    // If it's a genuine API failure (e.g. invalid key, quota, rate limit), propagate it
    throw error;
  }
}

module.exports = { generateAIReview };
