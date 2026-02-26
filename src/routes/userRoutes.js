const express = require('express');
const router = express.Router();
const { ensureAuthenticated } = require('../middleware/auth');

// Dashboard
router.get('/dashboard', ensureAuthenticated, (req, res) => {
  res.render('dashboard');
});

module.exports = router;
