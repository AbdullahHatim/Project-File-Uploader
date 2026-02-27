const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const passport = require('passport');
const prisma = require('../config/db');
const { body, validationResult } = require('express-validator');

// Login Page
router.get('/login', (req, res) => {
  res.render('login');
});

// Register Page
router.get('/register', (req, res) => {
  res.render('register');
});

// Register Handle
router.post('/register', [
  body('name').notEmpty().withMessage('Name is required'),
  body('email').isEmail().withMessage('Please enter a valid email'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters long'),
  body('confirmPassword').custom((value, { req }) => {
    if (value !== req.body.password) {
      throw new Error('Passwords do not match');
    }
    return true;
  })
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.render('register', { 
      errors: errors.array(),
      name: req.body.name,
      email: req.body.email,
      password: req.body.password,
      confirmPassword: req.body.confirmPassword
    });
  }

  const { name, email, password } = req.body;
  
  try {
    const userExists = await prisma.user.findUnique({ where: { email } });
    if (userExists) {
      return res.render('register', { 
        errors: [{ msg: 'Email already exists' }],
        name, email, password, confirmPassword: req.body.confirmPassword
      });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword
      }
    });

    res.redirect('/login');
  } catch (err) {
    console.error(err);
    res.render('register', { 
      errors: [{ msg: 'Registration failed' }],
      name, email, password, confirmPassword: req.body.confirmPassword
    });
  }
});

// Login Handle
router.post('/login', [
  body('email').isEmail().withMessage('Please enter a valid email'),
  body('password').notEmpty().withMessage('Password is required')
], (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.render('login', { 
      errors: errors.array(),
      email: req.body.email
    });
  }

  passport.authenticate('local', {
    successRedirect: '/users/dashboard',
    failureRedirect: '/login',
    failureFlash: false
  })(req, res, next);
});

// Logout
router.get('/logout', (req, res) => {
  req.logout((err) => {
    if (err) return next(err);
    res.redirect('/login');
  });
});

module.exports = router;
