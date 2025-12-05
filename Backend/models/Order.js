const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  dealerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
  items: [{
    itemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Item',
    },
    name: String,
    quantity: Number,
    price: Number,
  }],
  currentStatus: {
    type: String,
    enum: ['placed', 'accepted', 'picked', 'in_transit', 'delivered'],
    default: 'placed',
  },
  statusHistory: [{
    status: {
      type: String,
      enum: ['placed', 'accepted', 'picked', 'in_transit', 'delivered'],
    },
    byRole: {
      type: String,
      enum: ['user', 'dealer'],
    },
    at: {
      type: Date,
      default: Date.now,
    },
  }],
  deliveryLocation: {
    address: String,
    latitude: Number,
    longitude: Number,
  },
  dealerLocation: {
    address: String,
    latitude: Number,
    longitude: Number,
  },
  liveLocation: {
    dealer: {
      latitude: Number,
      longitude: Number,
      updatedAt: Date,
    },
    user: {
      latitude: Number,
      longitude: Number,
      updatedAt: Date,
    },
  },
}, {
  timestamps: true,
});

// Add initial status to history
orderSchema.pre('save', function() {
  if (this.isNew) {
    this.statusHistory.push({
      status: this.currentStatus,
      byRole: 'user',
      at: new Date(),
    });
  }
});

module.exports = mongoose.model('Order', orderSchema);
