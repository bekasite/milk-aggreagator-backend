const mongoose = require('mongoose');
const User = require('../models/User');
const Product = require('../models/Product');
require('dotenv').config();

const initialProducts = [
  {
    name: 'Fresh Cow Milk',
    description: 'Pure organic cow milk, pasteurized, 1 liter',
    price: 25.00,
    category: 'Milk',
    stockCount: 100,
    imageUrl: '/images/milk1.jpg',
    unit: 'Liter'
  },
  {
    name: 'Buffalo Milk',
    description: 'Rich and creamy buffalo milk, 1 liter',
    price: 35.00,
    category: 'Milk',
    stockCount: 75,
    imageUrl: '/images/milk2.jpg',
    unit: 'Liter'
  },
  {
    name: 'Greek Yogurt',
    description: 'High-protein Greek yogurt, 500g',
    price: 45.00,
    category: 'Yogurt',
    stockCount: 50,
    imageUrl: '/images/yogurt1.jpg',
    unit: 'Kg'
  },
  {
    name: 'Cheddar Cheese',
    description: 'Aged cheddar cheese block, 250g',
    price: 150.00,
    category: 'Cheese',
    stockCount: 30,
    imageUrl: '/images/cheese1.jpg',
    unit: 'Piece'
  },
  {
    name: 'Fresh Butter',
    description: 'Unsalted fresh butter, 200g',
    price: 80.00,
    category: 'Butter',
    stockCount: 40,
    imageUrl: '/images/butter1.jpg',
    unit: 'Piece'
  },
  {
    name: 'Fresh Cream',
    description: 'Heavy whipping cream, 250ml',
    price: 60.00,
    category: 'Cream',
    stockCount: 35,
    imageUrl: '/images/cream1.jpg',
    unit: 'Piece'
  }
];

async function initializeDatabase() {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ MongoDB connected successfully');

    // Clear existing data
    console.log('Clearing existing data...');
    await User.deleteMany({});
    await Product.deleteMany({});
    console.log('✅ Existing data cleared');

    // Create admin user
    console.log('Creating admin user...');
    const adminUser = new User({
      username: 'admin',
      password: 'admin123',
      role: 'Admin',
      phone: '+1234567890',
      email: 'admin@realmilk.com',
      isActive: true
    });
    await adminUser.save();
    console.log('✅ Admin user created (username: admin, password: admin123)');

    // Create sample customer
    console.log('Creating sample customer...');
    const customerUser = new User({
      username: 'customer1',
      password: 'customer123',
      role: 'Customer',
      address: '123 Main Street, City Center, Metro City',
      phone: '+0987654321',
      email: 'customer1@example.com',
      isActive: true
    });
    await customerUser.save();
    console.log('✅ Sample customer created (username: customer1, password: customer123)');

    // Create sample delivery personnel
    console.log('Creating sample delivery personnel...');
    const deliveryUser = new User({
      username: 'delivery1',
      password: 'delivery123',
      role: 'Delivery',
      address: '456 Delivery Street, Logistics Area, Metro City',
      phone: '+1122334455',
      email: 'delivery1@realmilk.com',
      isActive: true
    });
    await deliveryUser.save();
    console.log('✅ Sample delivery person created (username: delivery1, password: delivery123)');

    // Create another delivery person
    const deliveryUser2 = new User({
      username: 'delivery2',
      password: 'delivery123',
      role: 'Delivery',
      address: '789 Express Road, North District, Metro City',
      phone: '+5566778899',
      email: 'delivery2@realmilk.com',
      isActive: true
    });
    await deliveryUser2.save();
    console.log('✅ Second delivery person created (username: delivery2, password: delivery123)');

    // Insert products
    console.log('Inserting sample products...');
    for (const productData of initialProducts) {
      const product = new Product(productData);
      await product.save();
    }
    console.log(`✅ ${initialProducts.length} sample products inserted`);

    console.log('\n🎉 Database initialization completed successfully!');
    console.log('\n=== LOGIN CREDENTIALS ===');
    console.log('Admin:');
    console.log('  Username: admin');
    console.log('  Password: admin123');
    console.log('\nCustomer:');
    console.log('  Username: customer1');
    console.log('  Password: customer123');
    console.log('\nDelivery Persons:');
    console.log('  Username: delivery1');
    console.log('  Password: delivery123');
    console.log('  Username: delivery2');
    console.log('  Password: delivery123');
    console.log('\n=== ACCESS URLS ===');
    console.log('Frontend: http://localhost:3000');
    console.log('Backend API: http://localhost:5000');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Initialization failed:', error);
    process.exit(1);
  }
}

initializeDatabase();