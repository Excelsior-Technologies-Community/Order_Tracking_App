const express = require('express');
const Item = require('../models/Item');
const { auth, roleCheck } = require('../middleware/auth');

const router = express.Router();

// Create item (Dealer only)
router.post('/', auth, roleCheck(['dealer']), async (req, res) => {
  try {
    const { name, description, price, stock } = req.body;

    if (!name || !price) {
      return res.status(400).json({ message: 'Name and price are required' });
    }

    const item = new Item({
      name,
      description,
      price,
      stock: stock || 0,
      dealerId: req.user._id,
    });

    await item.save();
    res.status(201).json(item);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get all active items (User can view)
router.get('/', auth, async (req, res) => {
  try {
    const items = await Item.find({ isActive: true })
      .populate('dealerId', 'name email')
      .sort({ createdAt: -1 });
    res.json(items);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get dealer's items (Dealer only)
router.get('/dealer/my-items', auth, roleCheck(['dealer']), async (req, res) => {
  try {
    const items = await Item.find({ dealerId: req.user._id })
      .sort({ createdAt: -1 });
    res.json(items);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update item (Dealer only - own items)
router.patch('/:id', auth, roleCheck(['dealer']), async (req, res) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) {
      return res.status(404).json({ message: 'Item not found' });
    }

    if (item.dealerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    Object.assign(item, req.body);
    await item.save();
    res.json(item);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Delete item (Dealer only - own items)
router.delete('/:id', auth, roleCheck(['dealer']), async (req, res) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) {
      return res.status(404).json({ message: 'Item not found' });
    }

    if (item.dealerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    // Soft delete by setting isActive to false
    item.isActive = false;
    await item.save();
    res.json({ message: 'Item deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;

