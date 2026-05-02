const express = require('express');
const { body, validationResult } = require('express-validator');
const { registerUser, loginUser } = require('../auth');
const router = express.Router();

router.post('/register',
  body('email').isEmail().withMessage('Must be a valid email'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('fullName').notEmpty().withMessage('Full name is required'),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    
    try {
      const user = await registerUser(req.body.email, req.body.password, req.body.fullName);
      res.status(201).json({ message: 'User created successfully', user });
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  }
);

router.post('/login',
  body('email').isEmail(),
  body('password').notEmpty(),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    
    try {
      const { token, user } = await loginUser(req.body.email, req.body.password);
      res.json({ token, user });
    } catch (error) {
      res.status(401).json({ error: error.message });
    }
  }
);

module.exports = router;