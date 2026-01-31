const User = require('../models/User');

const authenticate = async (req, res, next) => {
  try {
    console.log('\n🔐 Authentication Start ==============')
    console.log('Endpoint:', req.method, req.originalUrl)
    
    // DEVELOPMENT MODE - SIMPLIFIED AUTH
    // In the authenticate function, update the development mode section:
if (process.env.NODE_ENV === 'development') {
    console.log('🚨 DEVELOPMENT MODE: Smart auth detection')
    
    // Check for specific user in body or query
    let username, password
    
    if (req.body.username && req.body.password) {
      username = req.body.username
      password = req.body.password
      console.log(`Found credentials in body: ${username}`)
    } else if (req.query.username && req.query.password) {
      username = req.query.username
      password = req.query.password
      console.log(`Found credentials in query: ${username}`)
    }
    
    if (username && password) {
      console.log(`Looking for user: ${username}`)
      const user = await User.findOne({ 
        username: username,
        password: password,
        isActive: true 
      })
      
      if (user) {
        console.log(`✅ Found real user: ${user.username}, Role: ${user.role}`)
        const userObj = user.toObject()
        delete userObj.password
        req.user = userObj
        return next()
      }
    }
    
    // Smart endpoint-based user assignment
    console.log('Using smart endpoint detection...')
    
    if (req.originalUrl.includes('/orders/') && req.originalUrl.includes('/assign') && req.method === 'PUT') {
      console.log('👑 Order assignment endpoint - using Admin user')
      req.user = {
        _id: 'admin-user-id',
        username: 'admin',
        role: 'Admin',
        isActive: true
      }
    }
    else if (req.originalUrl.includes('/orders/my-orders')) {
      console.log('🛒 Customer orders endpoint - using Customer user')
      req.user = {
        _id: 'customer-user-id',
        username: 'customer1',
        role: 'Customer',
        isActive: true
      }
    }
    else if (req.originalUrl.includes('/orders/delivery')) {
      console.log('🚚 Delivery orders endpoint - using Delivery user')
      req.user = {
        _id: 'delivery-user-id',
        username: 'delivery1',
        role: 'Delivery',
        isActive: true
      }
    }
    else if (req.originalUrl.includes('/orders') && req.method === 'GET' && !req.originalUrl.includes('/my-orders') && !req.originalUrl.includes('/delivery')) {
      console.log('📋 Admin orders list endpoint - using Admin user')
      req.user = {
        _id: 'admin-user-id',
        username: 'admin',
        role: 'Admin',
        isActive: true
      }
    }
    else if (req.originalUrl.includes('/auth/users')) {
      console.log('👥 Users endpoint - using Admin user')
      req.user = {
        _id: 'admin-user-id',
        username: 'admin',
        role: 'Admin',
        isActive: true
      }
    }
    else if (req.originalUrl.includes('/delivery/')) {
      console.log('🚚 Delivery management - using Admin user')
      req.user = {
        _id: 'admin-user-id',
        username: 'admin',
        role: 'Admin',
        isActive: true
      }
    }
    else if (req.originalUrl.includes('/products') && req.method === 'POST') {
      console.log('➕ Product creation - using Admin user')
      req.user = {
        _id: 'admin-user-id',
        username: 'admin',
        role: 'Admin',
        isActive: true
      }
    }
    else {
      console.log('👤 Default - using Admin user')
      req.user = {
        _id: 'admin-user-id',
        username: 'admin',
        role: 'Admin',
        isActive: true
      }
    }
    
    console.log(`✅ Assigned user: ${req.user.username}, Role: ${req.user.role}`)
    return next()
  }
    
    // PRODUCTION MODE - REAL AUTH
    console.log('🌐 PRODUCTION MODE: Real authentication')
    
    let username, password
    
    if (req.body.username && req.body.password) {
      username = req.body.username
      password = req.body.password
    }
    else if (req.query.username && req.query.password) {
      username = req.query.username
      password = req.query.password
    }
    
    if (!username || !password) {
      return res.status(401).json({ error: 'Authentication required' })
    }
    
    const user = await User.findOne({ 
      username: username.trim(),
      password: password,
      isActive: true 
    })
    
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' })
    }
    
    const userObj = user.toObject()
    delete userObj.password
    req.user = userObj
    
    console.log(`✅ Production auth successful: ${user.username}`)
    next()
    
  } catch (error) {
    console.error('❌ Authentication error:', error)
    res.status(500).json({ error: 'Authentication failed' })
  }
}

const roleAuth = (roles) => {
  return (req, res, next) => {
    if (!req.user) {
      console.log('❌ No user in request for role check')
      return res.status(401).json({ error: 'Authentication required' })
    }
    
    console.log(`👮 Role check: User role ${req.user.role}, Required: ${roles}`)
    
    if (!roles.includes(req.user.role)) {
      console.log(`⛔ Access denied for ${req.user.role} to ${req.originalUrl}`)
      return res.status(403).json({ 
        error: `Access denied. ${req.user.role} cannot access this resource.` 
      })
    }
    
    console.log('✅ Role check passed')
    next()
  }
}

module.exports = { authenticate, roleAuth }