const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();

// Get allowed origins from environment
const getCorsOrigins = () => {
  const origins = [];
  
  // Add FRONTEND_URL from .env
  if (process.env.FRONTEND_URL) {
    origins.push(process.env.FRONTEND_URL);
  }
  
  // Add any additional URLs from .env
  if (process.env.ADDITIONAL_FRONTEND_URLS) {
    const additionalUrls = process.env.ADDITIONAL_FRONTEND_URLS.split(',');
    origins.push(...additionalUrls.map(url => url.trim()));
  }
  
  // Always add local development URLs
  origins.push('http://localhost:3000');
  origins.push('http://localhost:5173');
  
  // Remove duplicates
  return [...new Set(origins.filter(Boolean))];
};

const allowedOrigins = getCorsOrigins();
console.log('🛡️  Allowed CORS origins:', allowedOrigins);

// CORS Configuration
const corsOptions = {
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps, curl, postman)
    if (!origin) {
      console.log('⚠️  No origin header, allowing request');
      return callback(null, true);
    }
    
    console.log(`🌐 Incoming request from origin: ${origin}`);
    
    // Check if origin is in allowed list
    const isAllowed = allowedOrigins.some(allowedOrigin => {
      // Exact match
      if (origin === allowedOrigin) return true;
      
      // Subdomain wildcard match (e.g., *.vercel.app)
      if (allowedOrigin.includes('*')) {
        const regex = new RegExp('^' + allowedOrigin.replace(/\*/g, '.*') + '$');
        return regex.test(origin);
      }
      
      return false;
    });
    
    if (isAllowed) {
      console.log(`✅ Origin ${origin} is allowed`);
      callback(null, true);
    } else {
      console.log(`❌ Origin ${origin} is NOT allowed`);
      callback(new Error(`Not allowed by CORS. Origin: ${origin}`));
    }
  },
  credentials: true, // REQUIRED for cookies/sessions
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type', 
    'Authorization', 
    'X-Requested-With', 
    'Accept', 
    'Origin',
    'Access-Control-Allow-Headers',
    'Access-Control-Allow-Origin'
  ],
  exposedHeaders: ['Set-Cookie', 'Authorization'],
  maxAge: 86400, // 24 hours
  preflightContinue: false,
  optionsSuccessStatus: 204
};

// Apply CORS middleware
app.use(cors(corsOptions));

// Handle preflight requests explicitly
app.options('*', cors(corsOptions));

// Other middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Database connection
mongoose.connect(process.env.MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => console.log('✅ MongoDB connected successfully'))
.catch(err => console.error('❌ MongoDB connection error:', err));

// Add a test endpoint to verify CORS
app.get('/api/cors-test', (req, res) => {
  res.json({
    message: 'CORS test successful',
    allowedOrigins: allowedOrigins,
    requestOrigin: req.headers.origin || 'No origin header',
    timestamp: new Date().toISOString()
  });
});

// Log all incoming requests for debugging
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.originalUrl}`);
  console.log('  Origin:', req.headers.origin);
  console.log('  Cookies:', req.headers.cookie ? 'Present' : 'None');
  next();
});

// Import and use routes...