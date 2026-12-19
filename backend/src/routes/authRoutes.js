import bcrypt from 'bcryptjs'
import crypto from 'node:crypto'
import { Router } from 'express'
import { store } from '../db/index.js'
import { requireAuth, signToken } from '../middleware/auth.js'

const VALID_ROLES = new Set(['visitor', 'organizer', 'admin'])
export const authRoutes = Router()

function sanitizeUser(user) {
  const { password_hash: _pw, ...safe } = user
  return safe
}

authRoutes.post('/register', async (req, res) => {
  try {
    const { name, email, password, role = 'visitor', organization = '' } = req.body ?? {}

    if (!name || !String(name).trim()) {
      return res.status(400).json({ error: 'Full name is required.' })
    }
    if (!email || !String(email).includes('@')) {
      return res.status(400).json({ error: 'A valid email address is required.' })
    }
    if (!password || String(password).length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' })
    }

    const safeRole = VALID_ROLES.has(role) ? role : 'visitor'
    const existing = await store.findUserByEmail(String(email).trim())
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' })
    }

    const password_hash = await bcrypt.hash(String(password), 10)
    const user = {
      id: crypto.randomUUID(),
      name: String(name).trim(),
      email: String(email).trim().toLowerCase(),
      password_hash,
      role: safeRole,
      organization: String(organization || '').trim(),
      status: 'active',
      created_at: new Date().toISOString(),
    }

    await store.createUser(user)
    const token = signToken(user)

    return res.status(201).json({
      token,
      user: sanitizeUser(user),
    })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

authRoutes.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body ?? {}
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' })
    }

    const user = await store.findUserByEmail(String(email).trim())
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' })
    }

    const valid = await bcrypt.compare(String(password), user.password_hash)
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password.' })
    }

    const token = signToken(user)
    return res.json({
      token,
      user: sanitizeUser(user),
    })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

authRoutes.get('/me', requireAuth, async (req, res) => {
  const user = await store.findUserById(req.user.sub)
  if (!user) {
    return res.status(404).json({ error: 'User not found.' })
  }
  return res.json({ user: sanitizeUser(user) })
})
