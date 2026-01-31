const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { authenticate, roleAuth } = require('../middleware/auth');

// Public routes
router.post('/register', authController.register);
router.post('/login', authController.login);
router.post('/profile', authController.getProfile);

// Admin only routes
router.get('/users', authenticate, roleAuth(['Admin']), authController.getAllUsers);
router.put('/users/:id', authenticate, roleAuth(['Admin']), authController.updateUser);

module.exports = router;