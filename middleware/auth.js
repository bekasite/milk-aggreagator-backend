const User = require('../models/User');

const authenticate = async (req, res, next) => {
  try {
    console.log('\n🔐 Authentication Check ==============')
    console.log('Request to:', req.method, req.originalUrl)
    
    let username, password, authSource
    
    // Check for credentials in body (POST/PUT)
    if (req.body.username && req.body.password) {
      username = req.body.username
      password = req.body.password
      authSource = 'body'
    } 
    // Check for credentials in query (GET/DELETE)
    else if (req.query.username && req.query.password) {
      username = req.query.username
      password = req.query.password
      authSource = 'query'
    }
    
    console.log(`Auth source: ${authSource || 'none'}`)
    
    if (!username || !password) {
      console.log('❌ No credentials provided')
      return res.status(401).json({ 
        error: 'Authentication required',
        details: 'Please provide username and password'
      })
    }
    
    console.log(`Looking up user: ${username}`)
    const user = await User.findOne({ 
      username: username.trim(),
      password: password,
      isActive: true 
    })
    
    if (!user) {
      console.log('❌ User not found or invalid credentials')
      return res.status(401).json({ 
        error: 'Invalid credentials',
        details: 'Username or password is incorrect'
      })
    }
    
    const userObj = user.toObject()
    delete userObj.password
    req.user = userObj
    
    console.log(`✅ Authenticated: ${user.username} (${user.role})`)
    next()
    
  } catch (error) {
    console.error('❌ Authentication error:', error)
    res.status(500).json({ 
      error: 'Authentication failed',
      details: error.message 
    })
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