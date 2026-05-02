const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { getDb } = require('./database');

const JWT_SECRET = process.env.JWT_SECRET || 'your_secret_key';

async function registerUser(email, password, fullName, username = null) {
  const db = getDb();
  const hashedPassword = await bcrypt.hash(password, 10);
  const finalUsername = username || email.split('@')[0];
  
  try {
    const result = await db.run(
      'INSERT INTO users (username, email, password, full_name) VALUES (?, ?, ?, ?)',
      [finalUsername, email, hashedPassword, fullName]
    );
    return { id: result.lastID, username: finalUsername, email, fullName };
  } catch (error) {
    if (error.message.includes('UNIQUE constraint failed')) {
      throw new Error('User already exists');
    }
    throw error;
  }
}

async function loginUser(email, password) {
  const db = getDb();
  const user = await db.get('SELECT * FROM users WHERE email = ?', [email]);
  
  if (!user) {
    throw new Error('Invalid credentials');
  }
  
  const isValid = await bcrypt.compare(password, user.password);
  if (!isValid) {
    throw new Error('Invalid credentials');
  }
  
  // Update last login
  await db.run('UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = ?', [user.id]);
  
  const token = jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
  
  return { 
    token, 
    user: { 
      id: user.id, 
      email: user.email, 
      username: user.username,
      fullName: user.full_name,
      role: user.role 
    } 
  };
}

function verifyToken(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    return res.status(401).json({ error: 'No token provided' });
  }
  
  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.userId = decoded.id;
    req.userRole = decoded.role;
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid token' });
  }
}

function verifyAdmin(req, res, next) {
  if (req.userRole !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
}

module.exports = { registerUser, loginUser, verifyToken, verifyAdmin };