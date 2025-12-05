const express = require('express');
const Order = require('../models/Order');
const Item = require('../models/Item');
const User = require('../models/User');
const { auth, roleCheck } = require('../middleware/auth');
const { emitToUser, emitToDealers, emitToOrder } = require('../socket');

const router = express.Router();

// Create order (User)
router.post('/', auth, roleCheck(['user']), async (req, res) => {
  try {
    const { items, deliveryLocation } = req.body; // items should be [{itemId, quantity}, ...]

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'Items are required' });
    }

    // Fetch item details and build order items
    const orderItems = [];
    for (const item of items) {
      const itemDoc = await Item.findById(item.itemId);
      if (!itemDoc || !itemDoc.isActive) {
        return res.status(400).json({ message: `Item ${item.itemId} not found or inactive` });
      }
      if (itemDoc.stock < item.quantity) {
        return res.status(400).json({ message: `Insufficient stock for ${itemDoc.name}` });
      }

      orderItems.push({
        itemId: itemDoc._id,
        name: itemDoc.name,
        quantity: item.quantity,
        price: itemDoc.price,
      });

      // Update stock
      itemDoc.stock -= item.quantity;
      await itemDoc.save();
    }

    // Get user location if not provided
    const user = await User.findById(req.user._id);
    const finalDeliveryLocation = deliveryLocation || (user.location ? {
      address: user.location.address || '',
      latitude: user.location.latitude || null,
      longitude: user.location.longitude || null,
    } : {});

    const order = new Order({
      userId: req.user._id,
      items: orderItems,
      deliveryLocation: finalDeliveryLocation,
    });
    await order.save();

    // Populate before emitting
    const populatedOrder = await Order.findById(order._id)
      .populate('userId', 'name email')
      .populate('items.itemId');

    // Emit to dealers
    emitToDealers('order:created', populatedOrder);

    res.status(201).json(order);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get user's orders (User)
router.get('/', auth, roleCheck(['user']), async (req, res) => {
  try {
    const orders = await Order.find({ userId: req.user._id })
      .populate('userId', 'name email')
      .populate('dealerId', 'name email')
      .populate('items.itemId')
      .sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get single order (User)
router.get('/:id', auth, roleCheck(['user']), async (req, res) => {
  try {
    const order = await Order.findOne({ _id: req.params.id, userId: req.user._id })
      .populate('userId', 'name email')
      .populate('dealerId', 'name email')
      .populate('items.itemId');
    if (!order) return res.status(404).json({ message: 'Order not found' });
    res.json(order);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get pending orders (Dealer)
router.get('/dealer/pending', auth, roleCheck(['dealer']), async (req, res) => {
  try {
    const orders = await Order.find({ currentStatus: 'placed' })
      .populate('userId', 'name email')
      .populate('items.itemId')
      .sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Accept order (Dealer)
router.patch('/dealer/:id/accept', auth, roleCheck(['dealer']), async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (order.currentStatus !== 'placed') return res.status(400).json({ message: 'Order not available' });

    // Get dealer location
    const dealer = await User.findById(req.user._id);
    
    order.dealerId = req.user._id;
    order.currentStatus = 'accepted';
    order.statusHistory.push({
      status: 'accepted',
      byRole: 'dealer',
      at: new Date(),
    });
    
    // Save dealer location
    if (dealer && dealer.location) {
      order.dealerLocation = {
        address: dealer.location.address || '',
        latitude: dealer.location.latitude || null,
        longitude: dealer.location.longitude || null,
      };
    }
    
    await order.save();

    // Populate before emitting
    const populatedOrder = await Order.findById(order._id)
      .populate('userId', 'name email')
      .populate('dealerId', 'name email')
      .populate('items.itemId');

    // Emit to user and order room
    emitToUser(order.userId.toString(), 'order:updated', populatedOrder);
    emitToOrder(order._id.toString(), 'order:updated', populatedOrder);

    res.json(populatedOrder);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update order status (Dealer)
router.patch('/dealer/:id/status', auth, roleCheck(['dealer']), async (req, res) => {
  try {
    const { status } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (order.dealerId.toString() !== req.user._id.toString()) return res.status(403).json({ message: 'Not authorized' });

    order.currentStatus = status;
    order.statusHistory.push({
      status,
      byRole: 'dealer',
      at: new Date(),
    });
    await order.save();

    // Populate before emitting
    const populatedOrder = await Order.findById(order._id)
      .populate('userId', 'name email')
      .populate('dealerId', 'name email')
      .populate('items.itemId');

    // Emit to user and order room
    emitToUser(order.userId.toString(), 'order:updated', populatedOrder);
    emitToOrder(order._id.toString(), 'order:updated', populatedOrder);

    res.json(populatedOrder);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Aggregation: Get latest status from statusHistory
router.get('/aggregation/latest-status', auth, async (req, res) => {
  try {
    const result = await Order.aggregate([
      {
        $project: {
          latestStatus: { $arrayElemAt: ['$statusHistory.status', -1] },
          userId: 1,
          dealerId: 1,
        },
      },
    ]);
    res.json(result);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Aggregation: Count orders by status
router.get('/aggregation/count-by-status', auth, async (req, res) => {
  try {
    const result = await Order.aggregate([
      {
        $group: {
          _id: '$currentStatus',
          count: { $sum: 1 },
        },
      },
    ]);
    res.json(result);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get dealer's accepted orders (Dealer)
router.get('/dealer/my-orders', auth, roleCheck(['dealer']), async (req, res) => {
  try {
    const orders = await Order.find({ dealerId: req.user._id })
      .populate('userId', 'name email')
      .populate('items.itemId')
      .sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Dealer dashboard summary
router.get('/dealer/summary', auth, roleCheck(['dealer']), async (req, res) => {
  try {
    const summary = await Order.aggregate([
      {
        $match: { dealerId: req.user._id },
      },
      {
        $group: {
          _id: '$currentStatus',
          count: { $sum: 1 },
        },
      },
    ]);
    const pending = summary.find(s => s._id === 'placed')?.count || 0;
    const accepted = summary.find(s => s._id === 'accepted')?.count || 0;
    const picked = summary.find(s => s._id === 'picked')?.count || 0;
    const inTransit = summary.find(s => s._id === 'in_transit')?.count || 0;
    const delivered = summary.find(s => s._id === 'delivered')?.count || 0;
    res.json({ pending, accepted, picked, inTransit, delivered });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update live location (for real-time tracking)
router.post('/:id/live-location', auth, async (req, res) => {
  try {
    const { latitude, longitude } = req.body;
    const order = await Order.findById(req.params.id);
    
    if (!order) return res.status(404).json({ message: 'Order not found' });
    
    // Check if user is part of this order
    const isUser = order.userId.toString() === req.user._id.toString();
    const isDealer = order.dealerId && order.dealerId.toString() === req.user._id.toString();
    
    if (!isUser && !isDealer) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    // Update live location
    if (isDealer) {
      order.liveLocation.dealer = {
        latitude,
        longitude,
        updatedAt: new Date(),
      };
    } else if (isUser) {
      order.liveLocation.user = {
        latitude,
        longitude,
        updatedAt: new Date(),
      };
    }

    await order.save();

    // Emit to order room for real-time updates
    emitToOrder(order._id.toString(), 'location:updated', {
      orderId: order._id,
      role: isDealer ? 'dealer' : 'user',
      latitude,
      longitude,
      timestamp: new Date(),
    });

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
