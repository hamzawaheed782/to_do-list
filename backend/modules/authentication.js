import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { ObjectId } from 'mongodb';

import { getdb } from '../database/db.js';

const JWT_SECRET = process.env.JWT_SECRET

export function signToken(userId) {
  return jwt.sign({ userId: userId.toString() }, JWT_SECRET, { expiresIn: '7d' });
}

export function setAuthCookie(res, token) {
  res.cookie('token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

export function authenticate(req, res, next) {
  const token = req.cookies?.token;
  if (!token) return res.status(401).json({ message: 'Authentication required' });

  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.clearCookie('token');
    return res.status(401).json({ message: 'Invalid or expired authentication token' });
  }
}

export async function register(req, res) {
  try {
    const { name = '', email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(normalizedEmail)) {
      return res.status(400).json({ message: 'Invalid email address' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    const users = getdb().collection('email');
    if (await users.findOne({ email: normalizedEmail })) {
      return res.status(409).json({ message: 'An account with this email already exists' });
    }

    const result = await users.insertOne({
      name: name.trim(),
      email: normalizedEmail,
      password: await bcrypt.hash(password, 12),
      createdAt: new Date(),
    });

    setAuthCookie(res, signToken(result.insertedId));
    return res.status(201).json({
      user: { id: result.insertedId, name: name.trim(), email: normalizedEmail },
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Could not register user' });
  }
}

export async function login(req, res) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const users = getdb().collection('email');
    const user = await users.findOne({ email: email.trim().toLowerCase() });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    setAuthCookie(res, signToken(user._id));
    return res.json({
      user: { id: user._id, name: user.name, email: user.email },
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Could not log in' });
  }
}

export async function me(req, res) {
  if (!ObjectId.isValid(req.user.userId)) {
    return res.status(401).json({ message: 'Invalid authentication token' });
  }

  const user = await getdb().collection('email').findOne(
    { _id: new ObjectId(req.user.userId) },
    { projection: { password: 0 } },
  );
  if (!user) return res.status(401).json({ message: 'User not found' });

  return res.json({ user: { id: user._id, name: user.name, email: user.email } });
}

export function logout(_req, res) {
  res.clearCookie('token');
  return res.json({ message: 'Logged out successfully' });
}
