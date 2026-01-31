const User = require('../models/User');
const Order = require('../models/Order');
const mongoose = require('mongoose');

// Get all delivery personnel
exports.getAllDeliveryPersonnel = async (req, res) => {
  try {
    const deliveryPersonnel = await User.find({ 
      role: 'Delivery',
      isActive: true 
    })
    .select('-password')
    .sort({ createdAt: -1 });
    
    // Get stats for each delivery person
    const personnelWithStats = await Promise.all(
      deliveryPersonnel.map(async (person) => {
        const stats = await Order.aggregate([
          { $match: { assignedDeliveryId: person._id } },
          {
            $group: {
              _id: '$status',
              count: { $sum: 1 },
              totalEarnings: { 
                $sum: { 
                  $cond: [
                    { $eq: ['$status', 'Delivered'] }, 
                    { $multiply: ['$totalPrice', 0.1] }, // 10% commission
                    0
                  ]
                }
              }
            }
          }
        ]);
        
        const totalOrders = stats.reduce((sum, stat) => sum + stat.count, 0);
        const completedOrders = stats.find(s => s._id === 'Delivered')?.count || 0;
        const pendingOrders = stats.find(s => s._id === 'Processing' || s._id === 'Shipped')?.count || 0;
        const totalEarnings = stats.reduce((sum, stat) => sum + stat.totalEarnings, 0);
        
        return {
          ...person.toObject(),
          stats: {
            totalOrders,
            completedOrders,
            pendingOrders,
            totalEarnings,
            efficiency: totalOrders > 0 ? ((completedOrders / totalOrders) * 100).toFixed(2) : 0
          }
        };
      })
    );
    
    res.json(personnelWithStats);
  } catch (error) {
    console.error('Get delivery personnel error:', error);
    res.status(500).json({ error: 'Failed to fetch delivery personnel' });
  }
};

// Get available delivery personnel (not assigned to pending orders)
exports.getAvailableDeliveryPersonnel = async (req, res) => {
  try {
    // Find delivery personnel who are busy (have pending/processing/shipped orders)
    const busyDeliveryIds = await Order.find({ 
      assignedDeliveryId: { $ne: null },
      status: { $in: ['Processing', 'Shipped', 'Confirmed'] }
    }).distinct('assignedDeliveryId');

    const availableDelivery = await User.find({
      role: 'Delivery',
      isActive: true,
      _id: { $nin: busyDeliveryIds }
    })
    .select('-password')
    .sort({ createdAt: -1 });

    res.json(availableDelivery);
  } catch (error) {
    console.error('Get available delivery error:', error);
    res.status(500).json({ error: 'Failed to fetch available delivery personnel' });
  }
};

// Get delivery stats
exports.getDeliveryStats = async (req, res) => {
  try {
    const { deliveryId } = req.params;
    
    const stats = await Order.aggregate([
      { 
        $match: { 
          assignedDeliveryId: new mongoose.Types.ObjectId(deliveryId),
          createdAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } // Last 30 days
        } 
      },
      {
        $group: {
          _id: {
            status: '$status',
            date: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }
          },
          count: { $sum: 1 },
          totalRevenue: { $sum: '$totalPrice' }
        }
      },
      {
        $group: {
          _id: '$_id.status',
          dailyStats: {
            $push: {
              date: '$_id.date',
              count: '$count',
              revenue: '$totalRevenue'
            }
          },
          totalCount: { $sum: '$count' },
          totalRevenue: { $sum: '$totalRevenue' }
        }
      }
    ]);

    // Calculate earnings (10% commission on delivered orders)
    const earningsStats = await Order.aggregate([
      { 
        $match: { 
          assignedDeliveryId: new mongoose.Types.ObjectId(deliveryId),
          status: 'Delivered'
        } 
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$deliveryCompletedAt' } },
          earnings: { $sum: { $multiply: ['$totalPrice', 0.1] } },
          orderCount: { $sum: 1 }
        }
      },
      { $sort: { _id: -1 } },
      { $limit: 6 }
    ]);

    res.json({
      statusStats: stats,
      earningsStats,
      summary: {
        totalAssigned: stats.reduce((sum, stat) => sum + stat.totalCount, 0),
        totalDelivered: stats.find(s => s._id === 'Delivered')?.totalCount || 0,
        totalEarnings: earningsStats.reduce((sum, stat) => sum + stat.earnings, 0)
      }
    });
  } catch (error) {
    console.error('Get delivery stats error:', error);
    res.status(500).json({ error: 'Failed to fetch delivery statistics' });
  }
};

// Get delivery performance metrics
exports.getDeliveryPerformance = async (req, res) => {
  try {
    const { deliveryId } = req.params;
    
    // Get all orders assigned to this delivery person
    const orders = await Order.find({ assignedDeliveryId: deliveryId })
      .select('status createdAt deliveryCompletedAt totalPrice')
      .sort({ createdAt: -1 });
    
    if (orders.length === 0) {
      return res.json({
        performance: {
          averageDeliveryTime: 0,
          onTimeRate: 0,
          customerRating: 0,
          completedOrders: 0,
          efficiency: 0
        }
      });
    }
    
    // Calculate average delivery time (in hours)
    const deliveredOrders = orders.filter(o => o.status === 'Delivered' && o.deliveryCompletedAt);
    let totalDeliveryTime = 0;
    let onTimeDeliveries = 0;
    
    deliveredOrders.forEach(order => {
      const deliveryTime = (order.deliveryCompletedAt - order.createdAt) / (1000 * 60 * 60); // hours
      totalDeliveryTime += deliveryTime;
      
      // Consider on-time if delivered within 24 hours
      if (deliveryTime <= 24) {
        onTimeDeliveries++;
      }
    });
    
    const averageDeliveryTime = deliveredOrders.length > 0 
      ? (totalDeliveryTime / deliveredOrders.length).toFixed(2) 
      : 0;
    
    const onTimeRate = deliveredOrders.length > 0
      ? ((onTimeDeliveries / deliveredOrders.length) * 100).toFixed(2)
      : 0;
    
    // Mock customer rating (in real app, this would come from a reviews table)
    const customerRating = (3.5 + Math.random() * 1.5).toFixed(1); // Random between 3.5 and 5.0
    
    res.json({
      performance: {
        averageDeliveryTime: parseFloat(averageDeliveryTime),
        onTimeRate: parseFloat(onTimeRate),
        customerRating: parseFloat(customerRating),
        completedOrders: deliveredOrders.length,
        totalOrders: orders.length,
        efficiency: ((deliveredOrders.length / orders.length) * 100).toFixed(2)
      }
    });
  } catch (error) {
    console.error('Get delivery performance error:', error);
    res.status(500).json({ error: 'Failed to fetch delivery performance' });
  }
};

// Update delivery status
exports.updateDeliveryStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const { id } = req.params;
    
    const deliveryPerson = await User.findByIdAndUpdate(
      id,
      { 
        deliveryStatus: status,
        updatedAt: Date.now() 
      },
      { new: true }
    ).select('-password');
    
    if (!deliveryPerson) {
      return res.status(404).json({ error: 'Delivery person not found' });
    }
    
    res.json({
      message: 'Delivery status updated successfully',
      deliveryPerson
    });
  } catch (error) {
    console.error('Update delivery status error:', error);
    res.status(500).json({ error: 'Failed to update delivery status' });
  }
};

// Get delivery earnings
exports.getDeliveryEarnings = async (req, res) => {
  try {
    const { deliveryId } = req.params;
    const { period = 'month' } = req.query;
    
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
        startDate.setMonth(now.getMonth() - 1);
    }
    
    const earnings = await Order.aggregate([
      {
        $match: {
          assignedDeliveryId: new mongoose.Types.ObjectId(deliveryId),
          status: 'Delivered',
          deliveryCompletedAt: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$deliveryCompletedAt' }
          },
          earnings: { $sum: { $multiply: ['$totalPrice', 0.1] } }, // 10% commission
          orderCount: { $sum: 1 },
          totalRevenue: { $sum: '$totalPrice' }
        }
      },
      { $sort: { _id: 1 } }
    ]);
    
    const totalEarnings = earnings.reduce((sum, day) => sum + day.earnings, 0);
    const totalOrders = earnings.reduce((sum, day) => sum + day.orderCount, 0);
    
    res.json({
      period,
      earnings,
      summary: {
        totalEarnings,
        totalOrders,
        averageEarningsPerOrder: totalOrders > 0 ? (totalEarnings / totalOrders).toFixed(2) : 0
      }
    });
  } catch (error) {
    console.error('Get delivery earnings error:', error);
    res.status(500).json({ error: 'Failed to fetch delivery earnings' });
  }
};