const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const { authenticate, roleAuth } = require('../middleware/auth');

// CUSTOMER: Create new order (POST /api/orders)
router.post('/', authenticate, roleAuth(['Customer']), orderController.createOrder);

// CUSTOMER: Get user's orders (GET /api/orders/my-orders)
router.get('/my-orders', authenticate, roleAuth(['Customer']), orderController.getUserOrders);

// DELIVERY: Get delivery person's orders (GET /api/orders/delivery)
router.get('/delivery', authenticate, roleAuth(['Delivery']), orderController.getDeliveryOrders);

// ADMIN: Get all orders (GET /api/orders)
router.get('/', authenticate, roleAuth(['Admin']), orderController.getAllOrders);

// ADMIN: Get order statistics (GET /api/orders/stats)
router.get('/stats', authenticate, roleAuth(['Admin']), orderController.getOrderStats);

// SHARED: Get order by ID (GET /api/orders/:id)
router.get('/:id', authenticate, orderController.getOrderById);

// SHARED: Update order status (PUT /api/orders/:id/status)
router.put('/:id/status', authenticate, orderController.updateOrderStatus);

// SHARED: Cancel order (POST /api/orders/:id/cancel)
router.post('/:id/cancel', authenticate, orderController.cancelOrder);

// ADMIN: Assign delivery person (PUT /api/orders/:id/assign)
router.put('/:id/assign', authenticate, roleAuth(['Admin']), orderController.assignDelivery);

module.exports = router;