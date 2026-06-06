import { prisma } from '../index.js';
import bcrypt from 'bcryptjs';
import { OAuth2Client } from 'google-auth-library';
import {
  generateOTP, hashOTP, verifyOTP,
  generateAccessToken, generateRefreshToken, verifyRefreshToken,
  sendOTPEmail, generateVendorCode, refreshCookieOptions,
} from '../lib/auth.utils.js';

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

// Helper: build safe user response (never send password/otp fields)
function safeUser(user) {
  const { password, otpHash, refreshToken, otpAttempts, otpLastSentAt, ...safe } = user;
  return safe;
}

// ─────────────────────────────────────────────────────────────────────
// POST /api/auth/register
// ─────────────────────────────────────────────────────────────────────
export async function register(req, res) {
  try {
    const { name, email, password, role, organizationName, companyGST, vendorPhone, company, jobTitle, phone } = req.body;
    
    // Some fallback for demo inputs
    const userRole = role || 'vendor';
    const vendorName = organizationName || company || name;
    const vPhone = vendorPhone || phone;

    // Validate required fields
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, password are required.' });
    }

    const allowedRoles = ['admin', 'procurement_officer', 'manager', 'vendor'];
    if (!allowedRoles.includes(userRole)) {
      return res.status(400).json({ error: 'Invalid role.' });
    }

    if (password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters.' });
    }

    // Check email exists
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    // Generate OTP
    const otp = generateOTP();
    const otpHash = await hashOTP(otp);
    const otpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    const hashedPassword = await bcrypt.hash(password, 12);

    // Use Prisma $transaction to atomically create User + Vendor
    const user = await prisma.$transaction(async (tx) => {
      let vendorId = null;

      if (userRole === 'vendor') {
        const vendorCode = await generateVendorCode(tx);
        const newVendor = await tx.vendor.create({
          data: {
            name: vendorName,
            code: vendorCode,
            email: email,
            phone: vPhone || null,
            contactPerson: name,
            status: 'pending',
            category: '[]',
          },
        });
        vendorId = newVendor.id;
      }

      const newUser = await tx.user.create({
        data: {
          name,
          email,
          password: hashedPassword,
          role: userRole,
          isVerified: false,
          otpHash,
          otpExpires,
          otpAttempts: 0,
          otpLastSentAt: new Date(),
          vendorId: vendorId,
        },
      });

      return newUser;
    });

    // Send OTP email
    await sendOTPEmail(email, otp, name);

    return res.status(201).json({
      message: 'Account created. Please verify your email with the OTP sent.',
      verificationRequired: true,
      email: email,
      ...(process.env.NODE_ENV === 'development' && { devOtp: otp }),
    });
  } catch (err) {
    console.error('[register]', err);
    return res.status(500).json({ error: 'Registration failed. Please try again.' });
  }
}

// ─────────────────────────────────────────────────────────────────────
// POST /api/auth/login
// ─────────────────────────────────────────────────────────────────────
export async function login(req, res) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const user = await prisma.user.findUnique({ where: { email }, include: { vendor: true } });

    if (!user || !user.password) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const passwordMatch = await bcrypt.compare(password, user.password);
    if (!passwordMatch) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    // If not verified, trigger a fresh OTP and demand verification
    if (!user.isVerified) {
      if (user.otpLastSentAt) {
        const secondsSinceLast = (Date.now() - user.otpLastSentAt.getTime()) / 1000;
        if (secondsSinceLast < 60) {
          return res.status(429).json({
            error: `Please wait ${Math.ceil(60 - secondsSinceLast)}s before requesting a new code.`,
            verificationRequired: true,
            email,
          });
        }
      }

      const otp = generateOTP();
      const otpHash = await hashOTP(otp);
      await prisma.user.update({
        where: { id: user.id },
        data: { otpHash, otpExpires: new Date(Date.now() + 10 * 60 * 1000), otpAttempts: 0, otpLastSentAt: new Date() },
      });
      await sendOTPEmail(email, otp, user.name);

      return res.status(403).json({
        error: 'Your email is not verified. A new OTP has been sent.',
        verificationRequired: true,
        email,
        ...(process.env.NODE_ENV === 'development' && { devOtp: otp }),
      });
    }

    // Issue tokens
    const tokenPayload = { userId: user.id, role: user.role, vendorId: user.vendorId };
    const accessToken = generateAccessToken(tokenPayload);
    const refreshToken = generateRefreshToken({ userId: user.id });
    const refreshExpires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await prisma.user.update({
      where: { id: user.id },
      data: { refreshToken, refreshTokenExpires: refreshExpires, lastLoginAt: new Date() },
    });

    res.cookie('vendorbridge_refresh', refreshToken, refreshCookieOptions);

    return res.json({
      user: safeUser(user),
      accessToken,
    });
  } catch (err) {
    console.error('[login]', err);
    return res.status(500).json({ error: 'Login failed. Please try again.' });
  }
}

// ─────────────────────────────────────────────────────────────────────
// POST /api/auth/verify-otp
// ─────────────────────────────────────────────────────────────────────
export async function verifyOtp(req, res) {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) {
      return res.status(400).json({ error: 'Email and OTP are required.' });
    }

    const user = await prisma.user.findUnique({ where: { email }, include: { vendor: true } });

    if (!user) return res.status(404).json({ error: 'Account not found.' });
    if (user.isVerified) return res.status(400).json({ error: 'Email already verified. Please log in.' });

    if (user.otpAttempts >= 5) {
      return res.status(429).json({ error: 'Too many failed attempts. Please request a new OTP.', locked: true });
    }

    if (!user.otpExpires || new Date() > user.otpExpires) {
      return res.status(400).json({ error: 'OTP has expired. Please request a new one.', expired: true });
    }

    const valid = await verifyOTP(otp.trim(), user.otpHash);

    if (!valid) {
      await prisma.user.update({
        where: { id: user.id },
        data: { otpAttempts: { increment: 1 } },
      });
      const remaining = 5 - (user.otpAttempts + 1);
      return res.status(400).json({ error: `Invalid OTP. ${remaining} attempt${remaining !== 1 ? 's' : ''} remaining.` });
    }

    const verifiedUser = await prisma.user.update({
      where: { id: user.id },
      data: { isVerified: true, otpHash: null, otpExpires: null, otpAttempts: 0, lastLoginAt: new Date() },
      include: { vendor: true },
    });

    if (verifiedUser.vendorId) {
      await prisma.vendor.update({
        where: { id: verifiedUser.vendorId },
        data: { status: 'active' },
      });
    }

    const tokenPayload = { userId: verifiedUser.id, role: verifiedUser.role, vendorId: verifiedUser.vendorId };
    const accessToken = generateAccessToken(tokenPayload);
    const refreshToken = generateRefreshToken({ userId: verifiedUser.id });
    const refreshExpires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await prisma.user.update({
      where: { id: verifiedUser.id },
      data: { refreshToken, refreshTokenExpires: refreshExpires },
    });

    res.cookie('vendorbridge_refresh', refreshToken, refreshCookieOptions);

    return res.json({ message: 'Email verified successfully.', user: safeUser(verifiedUser), accessToken });
  } catch (err) {
    console.error('[verify-otp]', err);
    return res.status(500).json({ error: 'Verification failed. Please try again.' });
  }
}

// ─────────────────────────────────────────────────────────────────────
// POST /api/auth/resend-otp
// ─────────────────────────────────────────────────────────────────────
export async function resendOtp(req, res) {
  try {
    const { email } = req.body;
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user) return res.status(404).json({ error: 'Account not found.' });
    if (user.isVerified) return res.status(400).json({ error: 'Already verified.' });

    if (user.otpLastSentAt) {
      const elapsed = (Date.now() - user.otpLastSentAt.getTime()) / 1000;
      if (elapsed < 60) {
        return res.status(429).json({ error: `Please wait ${Math.ceil(60 - elapsed)} seconds before requesting a new code.`, retryAfter: Math.ceil(60 - elapsed) });
      }
    }

    const otp = generateOTP();
    const otpHash = await hashOTP(otp);

    await prisma.user.update({
      where: { id: user.id },
      data: { otpHash, otpExpires: new Date(Date.now() + 10 * 60 * 1000), otpAttempts: 0, otpLastSentAt: new Date() },
    });

    await sendOTPEmail(email, otp, user.name);

    return res.json({ message: 'New OTP sent to your email.', ...(process.env.NODE_ENV === 'development' && { devOtp: otp }) });
  } catch (err) {
    console.error('[resend-otp]', err);
    return res.status(500).json({ error: 'Failed to resend OTP.' });
  }
}

// ─────────────────────────────────────────────────────────────────────
// POST /api/auth/google
// ─────────────────────────────────────────────────────────────────────
export async function googleAuth(req, res) {
  try {
    const { credential, role } = req.body;
    if (!credential) return res.status(400).json({ error: 'Google credential is required.' });

    const ticket = await googleClient.verifyIdToken({ idToken: credential, audience: process.env.GOOGLE_CLIENT_ID });
    const payload = ticket.getPayload();
    const { sub: googleId, email, name, picture } = payload;

    if (!email) return res.status(400).json({ error: 'Google account has no email.' });

    let user = await prisma.user.findFirst({ where: { OR: [{ googleId }, { email }] }, include: { vendor: true } });

    if (!user) {
      if (!role) {
        return res.status(202).json({ needsRoleSelection: true, email, name, googleId, avatarUrl: picture });
      }

      const allowedRoles = ['admin', 'procurement_officer', 'manager', 'vendor'];
      if (!allowedRoles.includes(role)) return res.status(400).json({ error: 'Invalid role selected.' });

      user = await prisma.$transaction(async (tx) => {
        let vendorId = null;

        if (role === 'vendor') {
          const vendorCode = await generateVendorCode(tx);
          const newVendor = await tx.vendor.create({
            data: { name: name, code: vendorCode, email: email, contactPerson: name, status: 'active', category: '[]' },
          });
          vendorId = newVendor.id;
        }

        return tx.user.create({
          data: { name, email, googleId, avatarUrl: picture, role, isVerified: true, vendorId },
          include: { vendor: true },
        });
      });
    } else {
      if (!user.googleId) {
        user = await prisma.user.update({
          where: { id: user.id },
          data: { googleId, avatarUrl: picture || user.avatarUrl },
          include: { vendor: true },
        });
      }
    }

    const tokenPayload = { userId: user.id, role: user.role, vendorId: user.vendorId };
    const accessToken = generateAccessToken(tokenPayload);
    const refreshToken = generateRefreshToken({ userId: user.id });

    await prisma.user.update({
      where: { id: user.id },
      data: { refreshToken, refreshTokenExpires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), lastLoginAt: new Date() },
    });

    res.cookie('vendorbridge_refresh', refreshToken, refreshCookieOptions);

    return res.json({ user: safeUser(user), accessToken });
  } catch (err) {
    console.error('[google-auth]', err);
    return res.status(500).json({ error: 'Google authentication failed. Please try again.' });
  }
}

// ─────────────────────────────────────────────────────────────────────
// POST /api/auth/refresh
// ─────────────────────────────────────────────────────────────────────
export async function refreshAccessToken(req, res) {
  try {
    const token = req.cookies?.vendorbridge_refresh;
    if (!token) return res.status(401).json({ error: 'No refresh token.' });

    let decoded;
    try {
      decoded = verifyRefreshToken(token);
    } catch {
      return res.status(401).json({ error: 'Invalid or expired refresh token. Please log in again.' });
    }

    const user = await prisma.user.findUnique({ where: { id: decoded.userId }, include: { vendor: true } });

    if (!user || user.refreshToken !== token) return res.status(401).json({ error: 'Refresh token revoked. Please log in again.' });
    if (user.refreshTokenExpires && new Date() > user.refreshTokenExpires) return res.status(401).json({ error: 'Refresh token expired. Please log in again.' });

    const newAccessToken = generateAccessToken({ userId: user.id, role: user.role, vendorId: user.vendorId });
    return res.json({ accessToken: newAccessToken });
  } catch (err) {
    console.error('[refresh]', err);
    return res.status(500).json({ error: 'Failed to refresh token.' });
  }
}

// ─────────────────────────────────────────────────────────────────────
// POST /api/auth/logout
// ─────────────────────────────────────────────────────────────────────
export async function logout(req, res) {
  try {
    const token = req.cookies?.vendorbridge_refresh;
    if (token) {
      await prisma.user.updateMany({
        where: { refreshToken: token },
        data: { refreshToken: null, refreshTokenExpires: null },
      });
    }
    res.clearCookie('vendorbridge_refresh', { path: '/api/auth' });
    return res.json({ message: 'Logged out successfully.' });
  } catch (err) {
    return res.status(500).json({ error: 'Logout failed.' });
  }
}

// ─────────────────────────────────────────────────────────────────────
// GET /api/auth/me
// ─────────────────────────────────────────────────────────────────────
export async function getMe(req, res) {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.user.userId }, include: { vendor: true } });
    if (!user) return res.status(404).json({ error: 'User not found.' });
    return res.json({ user: safeUser(user) });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch user.' });
  }
}
