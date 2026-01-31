const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const { authenticate, roleAuth } = require('../middleware/auth');

// Public routes
router.get('/', productController.getAllProducts);
router.get('/:id', productController.getProductById);

// Admin only routes
router.post('/', authenticate, roleAuth(['Admin']), productController.createProduct);
router.put('/:id', authenticate, roleAuth(['Admin']), productController.updateProduct);
router.delete('/:id', authenticate, roleAuth(['Admin']), productController.deleteProduct);
router.patch('/:id/stock', authenticate, roleAuth(['Admin']), productController.updateStock);
router.get('/stats/summary', authenticate, roleAuth(['Admin']), productController.getProductStats);

module.exports = router;