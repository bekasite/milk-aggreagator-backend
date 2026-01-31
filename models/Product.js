const mongoose = require('mongoose');

const ProductSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    minlength: 2,
    maxlength: 100
  },
  description: {
    type: String,
    trim: true,
    maxlength: 500
  },
  price: {
    type: Number,
    required: true,
    min: 0
  },
  category: {
    type: String,
    enum: ['Milk', 'Cheese', 'Yogurt', 'Butter', 'Cream', 'Other'],
    required: true,
    default: 'Milk'
  },
  stockCount: {
    type: Number,
    required: true,
    min: 0,
    default: 0
  },
  imageUrl: {
    type: String,
    default: '/images/default-product.jpg'
  },
  isActive: {
    type: Boolean,
    default: true
  },
  unit: {
    type: String,
    enum: ['Liter', 'Kg', 'Piece', 'Pack'],
    default: 'Liter'
  },
  minOrderQuantity: {
    type: Number,
    min: 1,
    default: 1
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Update the updatedAt field on save
ProductSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Virtual for out of stock
ProductSchema.virtual('isOutOfStock').get(function() {
  return this.stockCount <= 0;
});

module.exports = mongoose.model('Product', ProductSchema);