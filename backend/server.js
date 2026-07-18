require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const { getDb } = require('./db');

const authRoutes = require('./routes/auth');
const reviewsRoutes = require('./routes/reviews');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
const allowedOrigins = [
  'http://localhost:5173',
  process.env.FRONTEND_URL
].filter(Boolean);

app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps, curl, or local diagnostic tests)
    if (!origin) return callback(null, true);
    
    const normalizedOrigin = origin.replace(/\/$/, '');
    
    // Auto-allow localhost, Vercel subdomains, and Render subdomains
    const isAllowed = 
      process.env.FRONTEND_URL === '*' || 
      allowedOrigins.some(o => o.replace(/\/$/, '') === normalizedOrigin) ||
      normalizedOrigin.endsWith('.vercel.app') ||
      normalizedOrigin.endsWith('.onrender.com') ||
      /^http:\/\/localhost:\d+$/.test(normalizedOrigin);

    if (isAllowed) {
      return callback(null, true);
    } else {
      console.warn(`CORS blocked request from origin: ${origin}`);
      return callback(null, false); // Safe CORS denial, prevents 500 errors
    }
  },
  credentials: true
}));


app.use(express.json({ limit: '10mb' })); // allow larger code files if uploaded
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/reviews', reviewsRoutes);

// Health Check / Diagnostics endpoint
app.get('/api/health', async (req, res) => {
  try {
    const db = await getDb();
    const testQuery = await db.get('SELECT 1 + 1 AS result');
    res.json({ 
      status: 'healthy', 
      database: testQuery.result === 2 ? 'connected' : 'error',
      linters: {
        eslint: 'ready',
        pylint: 'checked-at-run'
      }
    });
  } catch (error) {
    console.error('Health check failed:', error);
    res.status(500).json({ status: 'unhealthy', error: error.message });
  }
});

// Serve frontend build static files in production if needed
// (But for development, we will run the React dev server)
if (process.env.NODE_ENV === 'production') {
  const fs = require('fs');
  const distPath = path.join(__dirname, '../frontend/dist');
  
  if (fs.existsSync(distPath)) {
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    // API-only mode (when frontend is hosted on Vercel)
    app.get('/', (req, res) => {
      res.json({ 
        status: 'online', 
        message: 'AI Code Review Assistant API is running in production mode (decoupled).',
        endpoints: ['/api/auth', '/api/reviews']
      });
    });
  }
}


// Start Server after DB check
async function startServer() {
  try {
    console.log('Verifying SQLite connection...');
    await getDb();
    
    app.listen(PORT, () => {
      console.log(`========================================`);
      console.log(` AI CODE REVIEW SERVER RUNNING`);
      console.log(` Port: ${PORT}`);
      console.log(` Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log(` URL: http://localhost:${PORT}`);
      console.log(`========================================`);
    });
  } catch (err) {
    console.error('Fatal: Failed to start the server due to database issue:', err);
    process.exit(1);
  }
}

startServer();
