const express = require('express');
const router = express.Router();
const { getDb } = require('../db');
const auth = require('../middleware/auth');
const { runLinter } = require('../services/linters');
const { generateAIReview } = require('../services/ai');

// Function to calculate overall quality score based on issues
function calculateQualityScore(issues) {
  let score = 100;
  for (const issue of issues) {
    const sev = (issue.severity || 'low').toLowerCase();
    if (sev === 'high') {
      score -= 15;
    } else if (sev === 'medium') {
      score -= 8;
    } else {
      score -= 3;
    }
  }
  return Math.max(0, score);
}

// POST /api/reviews - Run the review pipeline
router.post('/', auth, async (req, res) => {
  try {
    const { code_snippet, language, source_type, filename } = req.body;

    if (!code_snippet || code_snippet.trim() === '') {
      return res.status(400).json({ error: 'Code snippet cannot be empty.' });
    }

    if (!language) {
      return res.status(400).json({ error: 'Please specify the code language.' });
    }

    const db = await getDb();

    // Step 1: Run appropriate linter
    console.log(`Step 1: Linting ${language} code...`);
    const staticResult = await runLinter(code_snippet, language);

    // Step 2: Send code + linter results to AI
    console.log(`Step 2: Sending to AI Review...`);
    let aiReviewResult;
    try {
      aiReviewResult = await generateAIReview(code_snippet, language, staticResult);
    } catch (aiErr) {
      console.error('AI Review generation failed:', aiErr);
      return res.status(502).json({ 
        error: 'AI Code Review service failed. Please check your API credentials and try again.',
        details: aiErr.message 
      });
    }

    // Step 3: Save review record in database
    console.log(`Step 3: Saving review results to database...`);
    const reviewInsert = await db.run(
      `INSERT INTO reviews (user_id, language, source_type, code_snippet, filename, static_analysis_result, ai_review_result) 
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user.id,
        language.trim(),
        source_type || 'paste',
        code_snippet,
        filename || null,
        JSON.stringify(staticResult),
        JSON.stringify(aiReviewResult)
      ]
    );

    const reviewId = reviewInsert.lastID;

    // Step 4: Extract and save all issues to the issues table
    // Combine static linter issues and AI issues
    const allIssuesToInsert = [];

    // Static linter issues
    if (Array.isArray(staticResult)) {
      for (const issue of staticResult) {
        allIssuesToInsert.push({
          review_id: reviewId,
          type: 'static',
          severity: issue.severity || 'medium',
          line_number: parseInt(issue.line, 10) || 1,
          message: issue.message || 'Linter warning',
          suggestion: issue.suggestion || null
        });
      }
    }

    // AI reviews issues
    if (aiReviewResult && Array.isArray(aiReviewResult.issues)) {
      for (const issue of aiReviewResult.issues) {
        allIssuesToInsert.push({
          review_id: reviewId,
          type: 'ai',
          severity: (issue.severity || 'medium').toLowerCase(),
          line_number: parseInt(issue.line, 10) || 1,
          message: issue.message || 'AI observation',
          suggestion: issue.suggestion || null
        });
      }
    }

    // Run batch insertions
    for (const issue of allIssuesToInsert) {
      await db.run(
        `INSERT INTO issues (review_id, type, severity, line_number, message, suggestion) 
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          issue.review_id,
          issue.type,
          issue.severity,
          issue.line_number,
          issue.message,
          issue.suggestion
        ]
      );
    }

    // Fetch newly created issues to return
    const savedIssues = await db.all('SELECT * FROM issues WHERE review_id = ?', [reviewId]);
    const score = calculateQualityScore(savedIssues);

    res.status(201).json({
      id: reviewId,
      language: language.trim(),
      source_type: source_type || 'paste',
      filename: filename || null,
      code_snippet,
      created_at: new Date().toISOString(),
      static_analysis_result: staticResult,
      ai_review_result: aiReviewResult,
      issues: savedIssues,
      score
    });

  } catch (error) {
    console.error('Review pipeline error:', error);
    res.status(500).json({ error: 'Server error processing code review.' });
  }
});

// GET /api/reviews - Get reviews history for the user
router.get('/', auth, async (req, res) => {
  try {
    const db = await getDb();
    
    // Fetch all reviews for this user
    const reviews = await db.all(
      `SELECT r.id, r.language, r.source_type, r.filename, r.created_at
       FROM reviews r 
       WHERE r.user_id = ? 
       ORDER BY r.created_at DESC`,
      [req.user.id]
    );

    // For each review, fetch its issues to compile issue counts and quality score
    const enrichedReviews = [];
    for (const review of reviews) {
      const issues = await db.all(
        'SELECT severity FROM issues WHERE review_id = ?',
        [review.id]
      );
      
      const score = calculateQualityScore(issues);
      
      enrichedReviews.push({
        ...review,
        issue_count: issues.length,
        score
      });
    }

    res.json(enrichedReviews);

  } catch (error) {
    console.error('Fetch history error:', error);
    res.status(500).json({ error: 'Server error fetching review history.' });
  }
});

// GET /api/reviews/:id - Get full detail for a specific review
router.get('/:id', auth, async (req, res) => {
  try {
    const db = await getDb();
    const reviewId = req.params.id;

    // Fetch review and ensure it belongs to this user
    const review = await db.get(
      'SELECT * FROM reviews WHERE id = ? AND user_id = ?',
      [reviewId, req.user.id]
    );

    if (!review) {
      return res.status(404).json({ error: 'Review not found or unauthorized.' });
    }

    // Fetch associated issues
    const issues = await db.all(
      'SELECT * FROM issues WHERE review_id = ? ORDER BY line_number ASC, type DESC',
      [reviewId]
    );

    const score = calculateQualityScore(issues);

    res.json({
      id: review.id,
      language: review.language,
      source_type: review.source_type,
      filename: review.filename,
      code_snippet: review.code_snippet,
      created_at: review.created_at,
      static_analysis_result: JSON.parse(review.static_analysis_result || '[]'),
      ai_review_result: JSON.parse(review.ai_review_result || '{}'),
      issues,
      score
    });

  } catch (error) {
    console.error('Fetch review detail error:', error);
    res.status(500).json({ error: 'Server error fetching review details.' });
  }
});

module.exports = router;
