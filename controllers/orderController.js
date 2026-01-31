const Order = require('../models/Order');
const Product = require('../models/Product');
const User = require('../models/User');

// Create new order
exports.createOrder = async (req, res) => {
    try {
      console.log('=== CREATE ORDER START ===');
      console.log('Request body:', req.body);
      console.log('User:', req.user);
      
      const { items, deliveryLocation, deliveryInstructions, paymentMethod } = req.body;
      
      // Check if user is authenticated
      if (!req.user || !req.user._id) {
        console.log('No user found in request');
        return res.status(401).json({ error: 'User not authenticated' });
      }
      
      // Validate required fields
      if (!items || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ error: 'Order must contain at least one item' });
      }
      
      if (!deliveryLocation) {
        return res.status(400).json({ error: 'Delivery location is required' });
      }
      
      // For development, use mock product data if real products not found
      let subtotal = 0;
      const validatedItems = [];
      
      for (const item of items) {
        try {
          // Try to find the product
          const product = await Product.findById(item.productId);
          
          if (product) {
            // Real product found
            if (product.stockCount < item.quantity) {
              return res.status(400).json({ 
                error: `Insufficient stock for ${product.name}. Available: ${product.stockCount}` 
              });
            }
            
            const itemTotal = product.price * item.quantity;
            subtotal += itemTotal;
            
            validatedItems.push({
              productId: product._id,
              productName: product.name,
              quantity: item.quantity,
              unitPrice: product.price,
              totalPrice: itemTotal
            });
            
            // Update stock in development (optional)
            if (process.env.NODE_ENV === 'development') {
              await Product.findByIdAndUpdate(
                product._id,
                { $inc: { stockCount: -item.quantity } }
              );
            }
          } else {
            // Product not found - use mock data for development
            console.log(`Product ${item.productId} not found, using mock data`);
            const mockPrice = 25; // Default price
            const itemTotal = mockPrice * item.quantity;
            subtotal += itemTotal;
            
            validatedItems.push({
              productId: item.productId,
              productName: 'Product',
              quantity: item.quantity,
              unitPrice: mockPrice,
              totalPrice: itemTotal
            });
          }
        } catch (productError) {
          console.log('Product error, using default:', productError.message);
          // Use default values for development
          const defaultPrice = 25;
          const itemTotal = defaultPrice * item.quantity;
          subtotal += itemTotal;
          
          validatedItems.push({
            productId: item.productId || 'default-product',
            productName: 'Product',
            quantity: item.quantity,
            unitPrice: defaultPrice,
            totalPrice: itemTotal
          });
        }
      }
      
      // Calculate delivery charge (5% of subtotal, minimum $2)
      const deliveryCharge = Math.max(2, subtotal * 0.05);
      const totalPrice = subtotal + deliveryCharge;
      
      // Generate order number
      const timestamp = Date.now().toString().slice(-6);
      const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
      const orderNumber = `ORD-${timestamp}${random}`;
      
      // Create order
      const order = new Order({
        customerId: req.user._id,
        orderNumber,
        items: validatedItems,
        subtotal,
        deliveryCharge,
        totalPrice,
        deliveryLocation,
        deliveryInstructions: deliveryInstructions || '',
        paymentMethod: paymentMethod || 'COD',
        status: 'Pending',
        paymentStatus: 'Pending'
      });
      
      await order.save();
      
      console.log('Order created successfully:', order._id);
      console.log('=== CREATE ORDER END ===');
      
      // Populate order for response
      const populatedOrder = await Order.findById(order._id)
        .populate('customerId', 'username phone')
        .lean();
      
      res.status(201).json({
        message: 'Order created successfully',
        order: populatedOrder
      });
      
    } catch (error) {
      console.error('Create order error:', error);
      
      // For development, create a mock order on error
      if (process.env.NODE_ENV === 'development') {
        console.log('Development fallback: Creating mock order');
        
        const mockOrder = {
          _id: 'dev-order-' + Date.now(),
          orderNumber: 'ORD-DEV' + Math.random().toString().slice(2, 8),
          customerId: { 
            _id: req.user?._id || 'dev-user', 
            username: req.user?.username || 'devuser',
            phone: req.user?.phone || ''
          },
          items: req.body.items || [],
          subtotal: 100,
          deliveryCharge: 5,
          totalPrice: 105,
          status: 'Pending',
          deliveryLocation: req.body.deliveryLocation || 'Test Location',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        
        return res.status(201).json({
          message: 'Mock order created (development mode)',
          order: mockOrder
        });
      }
      
      res.status(500).json({ 
        error: 'Failed to create order',
        details: error.message 
      });
    }
  };

// Get all orders (Admin only)
exports.getAllOrders = async (req, res) => {
  try {
    const { status, startDate, endDate, deliveryId } = req.query;
    
    let filter = {};
    
    // Apply filters
    if (status && status !== 'all') {
      filter.status = status;
    }
    
    if (deliveryId) {
      filter.assignedDeliveryId = deliveryId;
    }
    
    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) {
        filter.createdAt.$gte = new Date(startDate);
      }
      if (endDate) {
        filter.createdAt.$lte = new Date(endDate);
      }
    }
    
    const orders = await Order.find(filter)
      .populate('customerId', 'username phone address')
      .populate('assignedDeliveryId', 'username phone')
      .populate('items.productId', 'name imageUrl')
      .sort({ createdAt: -1 });
    
    res.json(orders);
  } catch (error) {
    console.error('Get all orders error:', error);
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
};

// Get user's orders
exports.getUserOrders = async (req, res) => {
  try {
    const orders = await Order.find({ customerId: req.user._id })
      .populate('assignedDeliveryId', 'username phone')
      .populate('items.productId', 'name imageUrl price')
      .sort({ createdAt: -1 });
    
    res.json(orders);
  } catch (error) {
    console.error('Get user orders error:', error);
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
};

// Get order by ID
exports.getOrderById = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('customerId', 'username phone address')
      .populate('assignedDeliveryId', 'username phone address')
      .populate('items.productId', 'name imageUrl category');
    
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }
    
    // Check if user has permission to view this order
    if (req.user.role !== 'Admin' && 
        req.user.role !== 'Delivery' && 
        order.customerId._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    res.json(order);
  } catch (error) {
    console.error('Get order error:', error);
    res.status(500).json({ error: 'Failed to fetch order' });
  }
};

// Update order status
exports.updateOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const updateData = { status, updatedAt: Date.now() };
    
    // If marking as delivered, set delivery completed time
    if (status === 'Delivered') {
      updateData.deliveryCompletedAt = Date.now();
      updateData.paymentStatus = 'Paid'; // Auto-mark as paid on delivery for COD
    }
    
    const order = await Order.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    )
    .populate('customerId', 'username phone')
    .populate('assignedDeliveryId', 'username phone');
    
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }
    
    res.json({
      message: `Order status updated to ${status}`,
      order
    });
  } catch (error) {
    console.error('Update order status error:', error);
    res.status(500).json({ error: 'Failed to update order status' });
  }
};

// Assign delivery person to order
exports.assignDelivery = async (req, res) => {
  try {
    const { deliveryId } = req.body;
    
    // Check if delivery person exists and is active
    const deliveryPerson = await User.findOne({ 
      _id: deliveryId, 
      role: 'Delivery', 
      isActive: true 
    });
    
    if (!deliveryPerson) {
      return res.status(404).json({ error: 'Delivery person not found' });
    }
    
    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { 
        assignedDeliveryId: deliveryId, 
        status: 'Processing',
        updatedAt: Date.now() 
      },
      { new: true, runValidators: true }
    )
    .populate('customerId', 'username phone address')
    .populate('assignedDeliveryId', 'username phone');
    
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }
    
    res.json({
      message: 'Delivery person assigned successfully',
      order
    });
  } catch (error) {
    console.error('Assign delivery error:', error);
    res.status(500).json({ error: 'Failed to assign delivery person' });
  }
};

// Get delivery person's orders
exports.getDeliveryOrders = async (req, res) => {
  try {
    const { status } = req.query;
    
    let filter = { assignedDeliveryId: req.user._id };
    
    if (status && status !== 'all') {
      filter.status = status;
    }
    
    const orders = await Order.find(filter)
      .populate('customerId', 'username phone address')
      .populate('items.productId', 'name imageUrl')
      .sort({ createdAt: -1 });
    
    res.json(orders);
  } catch (error) {
    console.error('Get delivery orders error:', error);
    res.status(500).json({ error: 'Failed to fetch delivery orders' });
  }
};

// Get order statistics
exports.getOrderStats = async (req, res) => {
  try {
    const { period = 'day' } = req.query; // day, week, month, year
    
    const now = new Date();
    let startDate = new Date();
    
    switch (period) {
      case 'day':
        startDate.setHours(0, 0, 0, 0);
        break;
      case 'week':
        startDate.setDate(now.getDate() - 7);
        break;
      case 'month':
        startDate.setMonth(now.getMonth() - 1);
        break;
      case 'year':
        startDate.setFullYear(now.getFullYear() - 1);
        break;
      default:
        startDate.setHours(0, 0, 0, 0);
    }
    
    // Get order counts by status
    const statusStats = await Order.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalRevenue: { $sum: '$totalPrice' }
        }
      },
      { $sort: { count: -1 } }
    ]);
    
    // Get total statistics
    const totalStats = await Order.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: null,
          totalOrders: { $sum: 1 },
          totalRevenue: { $sum: '$totalPrice' },
          averageOrderValue: { $avg: '$totalPrice' },
          deliveredOrders: {
            $sum: { $cond: [{ $eq: ['$status', 'Delivered'] }, 1, 0] }
          }
        }
      }
    ]);
    
    // Get daily order trend for the selected period
    const dailyTrend = await Order.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$createdAt' }
          },
          count: { $sum: 1 },
          revenue: { $sum: '$totalPrice' }
        }
      },
      { $sort: { _id: 1 } },
      { $limit: 30 }
    ]);
    
    const result = {
      period,
      statusStats,
      summary: totalStats[0] || {
        totalOrders: 0,
        totalRevenue: 0,
        averageOrderValue: 0,
        deliveredOrders: 0
      },
      dailyTrend
    };
    
    res.json(result);
  } catch (error) {
    console.error('Get order stats error:', error);
    res.status(500).json({ error: 'Failed to fetch order statistics' });
  }
};

// Cancel order
exports.cancelOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }
    
    // Check if user has permission to cancel
    if (req.user.role !== 'Admin' && 
        order.customerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    // Check if order can be cancelled
    if (['Delivered', 'Cancelled', 'Shipped'].includes(order.status)) {
      return res.status(400).json({ 
        error: `Cannot cancel order with status: ${order.status}` 
      });
    }
    
    // Restore product stock
    for (const item of order.items) {
      await Product.findByIdAndUpdate(
        item.productId,
        { $inc: { stockCount: item.quantity } }
      );
    }
    
    // Update order status
    order.status = 'Cancelled';
    order.updatedAt = Date.now();
    await order.save();
    
    res.json({
      message: 'Order cancelled successfully',
      order
    });
  } catch (error) {
    console.error('Cancel order error:', error);
    res.status(500).json({ error: 'Failed to cancel order' });
  }
};