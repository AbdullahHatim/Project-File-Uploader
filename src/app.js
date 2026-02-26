const express = require('express');
const session = require('express-session');
const passport = require('passport');
const path = require('path');
const prisma = require('./config/db');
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
  resave: true,
  saveUninitialized: true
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
