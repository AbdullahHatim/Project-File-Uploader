require('dotenv').config();
const express = require('express');
const session = require('express-session');
const { PrismaSessionStore } = require('@quixo3/prisma-session-store');
const passport = require('passport');
const path = require('path');
const prisma = require('./config/db');
const { ensureAuthenticated } = require('./middleware/auth');
require('./config/passport')(passport);

const app = express();

// View Engine
app.set('view engine', 'ejs');
app.set('views', __dirname + '/views');

// Static files
app.use(express.static(path.join(__dirname, 'public')));

// Middleware
app.use(express.urlencoded({ extended: false }));
app.use(express.json());
app.use(session({
  secret: process.env.SESSION_SECRET || 'secret',
  resave: false,
  saveUninitialized: false,
  cookie: {
    maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
  },
  store: new PrismaSessionStore(
    prisma,
    {
      checkPeriod: 2 * 60 * 1000,  // 2 minutes
      dbRecordIdIsSessionId: true,
      dbRecordIdFunction: undefined,
    }
  )
}));
app.use(passport.initialize());
app.use(passport.session());

// Global variables for views
app.use(async (req, res, next) => {
  res.locals.user = req.user || null;
  
  if (req.user) {
    try {
      const result = await prisma.file.aggregate({
        where: { userId: req.user.id },
        _sum: { size: true }
      });
      const totalSize = result._sum.size || 0;
      const limit = 250 * 1024 * 1024; // 250MB in bytes
      
      res.locals.storageUsed = totalSize;
      res.locals.storageLimit = limit;
      res.locals.storagePercentage = Math.min(Math.round((totalSize / limit) * 100), 100);
      
      // Helper to format bytes to human readable format
      res.locals.formatBytes = (bytes, decimals = 2) => {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const dm = decimals < 0 ? 0 : decimals;
        const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
      };
    } catch (err) {
      console.error('Error calculating storage:', err);
      res.locals.storageUsed = 0;
      res.locals.storageLimit = 250 * 1024 * 1024;
      res.locals.storagePercentage = 0;
    }
  } else {
    res.locals.storageUsed = 0;
    res.locals.storageLimit = 250 * 1024 * 1024;
    res.locals.storagePercentage = 0;
  }
  
  next();
});

// Routes
app.use('/', require('./routes/authRoutes'));
app.use('/users', require('./routes/userRoutes'));
app.use('/upload', require('./routes/uploadRoutes'));
app.use('/folders', require('./routes/folderRoutes'));
app.use('/', require('./routes/shareRoutes'));

// Home route
app.get('/', (req, res) => {
  res.redirect('/login');
});

// Global error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  const status = err.status || 500;
  const message = err.message || 'Internal Server Error';
  res.status(status).render('error', { status, message });
});

// 404 handler
app.use((req, res) => {
  res.status(404).render('error', { status: 404, message: 'Page Not Found' });
});

module.exports = app;
