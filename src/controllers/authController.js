const bcrypt = require('bcryptjs');
const passport = require('passport');
const { validationResult } = require('express-validator');
const User = require('../models/User');

exports.showLoginPage = (req, res) => {
  res.render('login');
};

exports.showRegisterPage = (req, res) => {
  res.render('register');
};

exports.registerUser = async (req, res) => {
  const errors = validationResult(req);
  const { name, email, password, confirmPassword } = req.body;

  if (!errors.isEmpty()) {
    return res.render('register', { 
      errors: errors.array(),
      name,
      email,
      password,
      confirmPassword
    });
  }
  
  try {
    const userExists = await User.findByEmail(email);
    if (userExists) {
      return res.render('register', { 
        errors: [{ msg: 'Email already exists' }],
        name, email, password, confirmPassword
      });
    }

    await User.create({
      name,
      email,
      password
    });

    res.redirect('/login');
  } catch (err) {
    console.error(err);
    res.render('register', { 
      errors: [{ msg: 'Registration failed' }],
      name, email, password, confirmPassword
    });
  }
};

exports.loginUser = (req, res, next) => {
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
};

exports.logoutUser = (req, res, next) => {
  req.logout((err) => {
    if (err) return next(err);
    res.redirect('/login');
  });
};
