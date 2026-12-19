import jwt from 'jsonwebtoken'
import { config } from '../config/env.js'

export function signToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
    },
    config.jwtSecret,
    { expiresIn: '24h' },
  )
}

export function requireAuth(req, res, next) {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : null

  if (!token) {
    return res.status(401).json({ error: 'Authentication token required.' })
  }

  try {
    const decoded = jwt.verify(token, config.jwtSecret)
    req.user = decoded
    return next()
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token.' })
  }
}

export function optionalAuth(req, _res, next) {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : null
  if (token) {
    try {
      req.user = jwt.verify(token, config.jwtSecret)
    } catch {
      req.user = null
    }
  }
  next()
}

export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: `Access denied. Required role: ${allowedRoles.join(' or ')}.`,
      })
    }
    return next()
  }
}
