const express = require('express');
const router = express.Router();
const deliveryController = require('../controllers/deliveryController');
const { authenticate, roleAuth } = require('../middleware/auth');

// Get all delivery personnel
router.get('/personnel', authenticate, roleAuth(['Admin']), deliveryController.getAllDeliveryPersonnel);

// Get available delivery personnel
router.get('/available', authenticate, roleAuth(['Admin']), deliveryController.getAvailableDeliveryPersonnel);

// Get delivery stats
router.get('/stats/:deliveryId', authenticate, roleAuth(['Admin', 'Delivery']), deliveryController.getDeliveryStats);

// Get delivery performance metrics
router.get('/performance/:deliveryId', authenticate, roleAuth(['Admin']), deliveryController.getDeliveryPerformance);

// Update delivery status
router.patch('/:id/status', authenticate, roleAuth(['Admin']), deliveryController.updateDeliveryStatus);

// Delivery earnings
router.get('/:deliveryId/earnings', authenticate, roleAuth(['Admin', 'Delivery']), deliveryController.getDeliveryEarnings);

module.exports = router;