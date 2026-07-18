const sqlite3 = require('sqlite3');
const { open } = require('sqlite');
const path = require('path');

const dbPath = path.join(__dirname, 'database.sqlite');
let db = null;

async function getDb() {
  if (db) return db;

  db = await open({
    filename: dbPath,
    driver: sqlite3.Database
  });

  // Enable foreign keys
  await db.run('PRAGMA foreign_keys = ON');

  // Initialize Schema
  await db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      language TEXT NOT NULL,
      source_type TEXT NOT NULL,
      code_snippet TEXT NOT NULL,
      filename TEXT,
      static_analysis_result TEXT, -- JSON stringified static issues
      ai_review_result TEXT,       -- JSON stringified AI results
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS issues (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      review_id INTEGER NOT NULL,
      type TEXT NOT NULL, -- 'static' or 'ai'
      severity TEXT NOT NULL, -- 'low', 'medium', 'high'
      line_number INTEGER,
      message TEXT NOT NULL,
      suggestion TEXT,
      FOREIGN KEY (review_id) REFERENCES reviews (id) ON DELETE CASCADE
    );
  `);

  console.log('SQLite database initialized successfully.');
  return db;
}

module.exports = { getDb };
