const express = require('express');
const session = require('express-session');
const { PrismaSessionStore } = require('@quixo3/prisma-session-store');
const passport = require('passport');
const multer = require('multer');
const path = require('path');
const prisma = require('./config/db');
const upload = require('./config/multer');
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
app.use((req, res, next) => {
  res.locals.user = req.user || null;
  next();
});

// Routes
app.use('/', require('./routes/authRoutes'));
app.use('/users', require('./routes/userRoutes'));

// Upload route
app.post('/upload', ensureAuthenticated, (req, res) => {
  const uploadSingle = upload.single('file');

  uploadSingle(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      // A Multer error occurred when uploading (e.g., file too large)
      let message = 'An error occurred during upload.';
      if (err.code === 'LIMIT_FILE_SIZE') {
        message = 'File is too large! Maximum limit is 10MB.';
      }
      return res.render('dashboard', { 
        user: req.user, 
        error_msg: message 
      });
    } else if (err) {
      // An unknown error occurred
      return res.render('dashboard', { 
        user: req.user, 
        error_msg: 'An unknown error occurred: ' + err.message 
      });
    }

    // Everything went fine
    if (!req.file) {
      return res.render('dashboard', { 
        user: req.user, 
        error_msg: 'Please select a file to upload' 
      });
    }
    
    // Save file metadata to database
    prisma.file.create({
      data: {
        filename: req.file.filename,
        path: req.file.path,
        size: req.file.size,
        mimetype: req.file.mimetype,
        userId: req.user.id
      }
    })
    .then(() => {
      res.render('dashboard', { 
        user: req.user, 
        success_msg: `File "${req.file.originalname}" uploaded and registered successfully!` 
      });
    })
    .catch(dbErr => {
      console.error('Database error:', dbErr);
      res.render('dashboard', { 
        user: req.user, 
        error_msg: 'File uploaded but failed to register in database.' 
      });
    });
  });
});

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
