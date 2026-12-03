import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';
import { ObjectId } from 'mongodb';
import { Resend } from 'resend';
import { getdb } from '../database/db.js';

const resendApiKey = process.env.RESEND_API_KEY;

const resend = resendApiKey
  ? new Resend(resendApiKey)
  : null;

const JWT_SECRET = process.env.JWT_SECRET;

function generateOtp() {
  return String(crypto.randomInt(100000, 1000000));
}

async function sendOtpEmail(email, otp) {
  if (!resend) {
    if (process.env.NODE_ENV !== 'production') {
      console.warn(`[Development] Verification code for ${email}: ${otp}`);
      return;
    }

    throw new Error('Email verification is not configured');
  }

  const { error } = await resend.emails.send({
    from: process.env.RESEND_FROM || 'Taskify <onboarding@resend.dev>',
    to: [email],
    subject: 'Verify your Taskify account',
    html: `<div style="font-family:Arial,sans-serif"><h2>Verify your email</h2><p>Your verification code is:</p><h1 style="letter-spacing:6px">${otp}</h1><p>This code expires in 10 minutes.</p></div>`,
  });

  if (error) {
    throw new Error(error.message || 'Could not send verification email');
  }
}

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

    const otp = generateOtp();
    await getdb().collection('pending_registrations').updateOne(
      { email: normalizedEmail },
      {
        $set: {
          name: name.trim(),
          passwordHash: await bcrypt.hash(password, 12),
          otpHash: await bcrypt.hash(otp, 10),
          expiresAt: new Date(Date.now() + 10 * 60 * 1000),
          createdAt: new Date(),
        },
      },
      { upsert: true },
    );

    await sendOtpEmail(normalizedEmail, otp);

    return res.status(200).json({
      message: 'Verification code sent to your email',
      email: normalizedEmail,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: error.message || 'Could not start registration' });
  }
}

export async function verify(req, res) {
  try {
    const email = req.body.email?.trim().toLowerCase();
    const otp = String(req.body.otp || '').trim();

    if (!email || !/^\d{6}$/.test(otp)) {
      return res.status(400).json({ message: 'A valid email and 6-digit code are required' });
    }

    const pendingCollection = getdb().collection('pending_registrations');
    const pending = await pendingCollection.findOne({ email });

    if (!pending) {
      return res.status(400).json({ message: 'No pending registration found' });
    }
    if (pending.expiresAt <= new Date()) {
      await pendingCollection.deleteOne({ _id: pending._id });
      return res.status(400).json({ message: 'Verification code has expired' });
    }
    if (!(await bcrypt.compare(otp, pending.otpHash))) {
      return res.status(400).json({ message: 'Invalid verification code' });
    }

    const users = getdb().collection('email');
    if (await users.findOne({ email })) {
      await pendingCollection.deleteOne({ _id: pending._id });
      return res.status(409).json({ message: 'An account with this email already exists' });
    }

    const result = await users.insertOne({
      name: pending.name,
      email,
      password: pending.passwordHash,
      emailVerified: true,
      createdAt: new Date(),
    });

    await pendingCollection.deleteOne({ _id: pending._id });
    setAuthCookie(res, signToken(result.insertedId));

    return res.status(201).json({
      message: 'Email verified and account created',
      user: { id: result.insertedId, name: pending.name, email },
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Could not verify account' });
  }
}

export async function resendVerification(req, res) {
  try {
    const email = req.body.email?.trim().toLowerCase();
    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }

    const pendingCollection = getdb().collection('pending_registrations');
    const pending = await pendingCollection.findOne({ email });
    if (!pending) {
      return res.status(400).json({ message: 'No pending registration found' });
    }

    const otp = generateOtp();
    await pendingCollection.updateOne(
      { _id: pending._id },
      { $set: { otpHash: await bcrypt.hash(otp, 10), expiresAt: new Date(Date.now() + 10 * 60 * 1000) } },
    );
    await sendOtpEmail(email, otp);

    return res.json({ message: 'A new verification code was sent' });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: error.message || 'Could not resend verification code' });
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
