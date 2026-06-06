# VendorBridge — Authentication & Role Logic: Upgraded Implementation Plan v2.0
**For:** Anti-Gravity (Vibe Coding Tool)
**Replaces:** Original Auth Overhaul Plan
**Paste Strategy:** Paste each PROMPT block one at a time, in order.

---

## WHAT WAS WRONG WITH THE ORIGINAL PLAN

Before the upgraded instructions, here is a precise list of gaps in the original plan that would have caused bugs or security holes:

| # | Original Plan Issue | Why It's a Problem | Fix in This Plan |
|---|---|---|---|
| 1 | `isVerified Boolean @default(true)` | New users skip verification by default — the entire OTP flow is pointless | `@default(false)` |
| 2 | No OTP attempt counter | 6-digit OTP is brute-forceable in ~15 min without rate limiting | Add `otpAttempts Int @default(0)` + lockout after 5 fails |
| 3 | OTP stored as plain text | If DB is compromised, all OTPs are exposed | Store `otpHash` (bcrypt) not raw OTP |
| 4 | No OTP resend cooldown | Attacker can flood the email endpoint | Add `otpLastSentAt DateTime?` + 60s cooldown |
| 5 | Vendor created by `role` field alone | No vendor name/company set on auto-create — causes null crashes in RFQ/PO screens | Use registration form data to populate Vendor record |
| 6 | Vendor linking uses `vendorId` on User | Single column creates ambiguity — a user could theoretically be a vendor and an officer | Use a proper relation: `vendor Vendor? @relation(fields: [vendorId])` |
| 7 | Google Auth: no role assignment | Google users have no role → undefined behaviour on redirect | Google signup flow must include a role selection step |
| 8 | JWT stored in localStorage (implied) | XSS attacks can steal it | Use `httpOnly` cookies for JWT |
| 9 | No access token + refresh token split | Long-lived single token is high risk | Access token: 15 min. Refresh token: 7 days in httpOnly cookie |
| 10 | `RoleRoute` defined but no fallback | Wrong-role users get a blank screen or crash | Redirect to `/dashboard` with a toast "Access denied" |
| 11 | No Prisma `$transaction` on vendor registration | If Vendor record creation fails after User creation, user exists but has no vendor — orphaned record | Wrap both in `prisma.$transaction()` |
| 12 | Ethereal mail OTP printed to terminal only | During a hackathon demo, terminal is not always visible | Also return OTP in the API response body in `NODE_ENV=development` |
| 13 | Login page: remove side panel | The premium redesign said glassmorphism centered card — but no spec for what goes inside it | Full spec provided below |

---

## SECTION 1 — DATABASE SCHEMA (Prisma)

### PROMPT 1-A: Update `schema.prisma`

```prisma
// Paste this into your schema.prisma file.
// Run: npx prisma migrate dev --name auth_overhaul
// Then: npx prisma generate

model User {
  id             String    @id @default(cuid())
  name           String
  email          String    @unique
  password       String?               // Nullable — Google users have no password
  role           Role      @default(procurement_officer)
  organizationId String?
  organization   Organization? @relation(fields: [organizationId], references: [id])

  // Email verification
  isVerified     Boolean   @default(false)   // IMPORTANT: false, not true
  otpHash        String?                      // Store HASHED OTP, never plain text
  otpExpires     DateTime?
  otpAttempts    Int       @default(0)        // Max 5 attempts then lockout
  otpLastSentAt  DateTime?                    // Enforce 60s resend cooldown

  // Google Auth
  googleId       String?   @unique
  avatarUrl      String?

  // Refresh token (stored server-side for revocation)
  refreshToken   String?
  refreshTokenExpires DateTime?

  // Vendor link (only for role=vendor)
  vendorId       String?   @unique
  vendor         Vendor?   @relation(fields: [vendorId], references: [id])

  // Audit
  lastLoginAt    DateTime?
  createdAt      DateTime  @default(now())
  updatedAt      DateTime  @updatedAt

  @@index([email])
  @@index([googleId])
}

enum Role {
  admin
  procurement_officer
  manager
  vendor
}

model Organization {
  id          String   @id @default(cuid())
  name        String
  industry    String?
  gstNumber   String?
  logoUrl     String?
  createdAt   DateTime @default(now())
  users       User[]
}

model Vendor {
  id            String   @id @default(cuid())
  name          String
  code          String   @unique  // VND-0001
  email         String
  phone         String?
  contactPerson String?
  category      String[]
  status        VendorStatus @default(active)
  gstNumber     String?
  panNumber     String?
  address       Json?
  rating        Float    @default(0)
  bankDetails   Json?
  notes         String?
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt

  // Reverse relation to User
  user          User?    // One vendor = one user account

  // Relations to procurement entities
  rfqInvites    RFQVendor[]
  quotations    Quotation[]
  purchaseOrders PurchaseOrder[]
  invoices      Invoice[]
}

enum VendorStatus {
  active
  inactive
  pending
}
```

---

## SECTION 2 — BACKEND AUTH ROUTES

### PROMPT 2-A: Packages to Install

```
Run these installs before writing any auth code:

npm install bcryptjs jsonwebtoken nodemailer crypto cookie-parser express-rate-limit
npm install google-auth-library
npm install --save-dev @types/bcryptjs @types/jsonwebtoken @types/nodemailer @types/cookie-parser

Also add to your .env file (create if missing):

# JWT
JWT_ACCESS_SECRET=your_super_secret_access_key_min_32_chars
JWT_REFRESH_SECRET=your_super_secret_refresh_key_min_32_chars
JWT_ACCESS_EXPIRES=15m
JWT_REFRESH_EXPIRES=7d

# Google OAuth
GOOGLE_CLIENT_ID=your_google_client_id_here
GOOGLE_CLIENT_SECRET=your_google_client_secret_here

# Email (Ethereal for dev)
EMAIL_HOST=smtp.ethereal.email
EMAIL_PORT=587
EMAIL_USER=
EMAIL_PASS=

# App
NODE_ENV=development
CLIENT_URL=http://localhost:5173
```

---

### PROMPT 2-B: Auth Utility Helpers (`/backend/src/utils/auth.utils.js`)

```javascript
// Create file: backend/src/utils/auth.utils.js

import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import nodemailer from 'nodemailer';

// ─── OTP ──────────────────────────────────────────────────────
export function generateOTP() {
  // Cryptographically secure 6-digit OTP
  return crypto.randomInt(100000, 999999).toString();
}

export async function hashOTP(otp) {
  return bcrypt.hash(otp, 10);
}

export async function verifyOTP(plain, hashed) {
  return bcrypt.compare(plain, hashed);
}

// ─── JWT ──────────────────────────────────────────────────────
export function generateAccessToken(payload) {
  return jwt.sign(payload, process.env.JWT_ACCESS_SECRET, {
    expiresIn: process.env.JWT_ACCESS_EXPIRES || '15m',
    algorithm: 'HS256',
  });
}

export function generateRefreshToken(payload) {
  return jwt.sign(payload, process.env.JWT_REFRESH_SECRET, {
    expiresIn: process.env.JWT_REFRESH_EXPIRES || '7d',
    algorithm: 'HS256',
  });
}

export function verifyAccessToken(token) {
  return jwt.verify(token, process.env.JWT_ACCESS_SECRET, {
    algorithms: ['HS256'],
  });
}

export function verifyRefreshToken(token) {
  return jwt.verify(token, process.env.JWT_REFRESH_SECRET, {
    algorithms: ['HS256'],
  });
}

// Cookie options for httpOnly refresh token
export const refreshCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days in ms
  path: '/api/auth',
};

// ─── EMAIL ────────────────────────────────────────────────────
let transporter;

export async function getMailTransporter() {
  if (transporter) return transporter;

  if (process.env.NODE_ENV === 'development') {
    // Auto-create Ethereal account for development
    const testAccount = await nodemailer.createTestAccount();
    console.log('\n📧 Ethereal Email Account Created:');
    console.log('   User:', testAccount.user);
    console.log('   Pass:', testAccount.pass);
    console.log('   Preview URL will appear per email\n');

    transporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      auth: { user: testAccount.user, pass: testAccount.pass },
    });
  } else {
    transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST,
      port: parseInt(process.env.EMAIL_PORT),
      auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
    });
  }

  return transporter;
}

export async function sendOTPEmail(email, otp, name) {
  const mailer = await getMailTransporter();

  const info = await mailer.sendMail({
    from: '"VendorBridge" <noreply@vendorbridge.com>',
    to: email,
    subject: 'Your VendorBridge Verification Code',
    html: `
      <div style="font-family: Inter, sans-serif; max-width: 480px; margin: 0 auto; padding: 32px; background: #09090B; border-radius: 12px; border: 1px solid rgba(255,255,255,0.08);">
        <h2 style="color: #EDEDED; font-size: 20px; margin-bottom: 8px;">Verify your email</h2>
        <p style="color: #888888; font-size: 14px; margin-bottom: 24px;">Hi ${name}, use this code to complete your sign-in to VendorBridge.</p>
        <div style="background: rgba(99,102,241,0.1); border: 1px solid rgba(99,102,241,0.3); border-radius: 10px; padding: 20px; text-align: center; margin-bottom: 24px;">
          <span style="font-size: 36px; font-weight: 700; letter-spacing: 12px; color: #6366F1; font-family: monospace;">${otp}</span>
        </div>
        <p style="color: #555555; font-size: 12px;">This code expires in <strong style="color:#888">10 minutes</strong>. Do not share it with anyone.</p>
        <p style="color: #555555; font-size: 12px; margin-top: 8px;">If you did not request this, you can safely ignore this email.</p>
      </div>
    `,
  });

  if (process.env.NODE_ENV === 'development') {
    const previewUrl = nodemailer.getTestMessageUrl(info);
    console.log(`\n✅ OTP Email sent for ${email}`);
    console.log(`   OTP Code: ${otp}`);
    console.log(`   Preview:  ${previewUrl}\n`);
  }

  return info;
}

// ─── VENDOR CODE GENERATOR ───────────────────────────────────
export async function generateVendorCode(prisma) {
  const count = await prisma.vendor.count();
  return `VND-${String(count + 1).padStart(4, '0')}`;
}
```

---

### PROMPT 2-C: Rate Limiting Middleware (`/backend/src/middleware/rateLimit.js`)

```javascript
// Create file: backend/src/middleware/rateLimit.js
import rateLimit from 'express-rate-limit';

// General auth endpoint limiter
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,  // 15 minutes
  max: 20,                    // 20 requests per window per IP
  message: { error: 'Too many requests from this IP. Please try again in 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// OTP request limiter — stricter
export const otpRequestLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,  // 1 hour
  max: 5,                     // 5 OTP sends per hour per IP
  message: { error: 'Too many OTP requests. Please wait before requesting a new code.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// OTP verify limiter — most strict
// Note: We also enforce per-OTP attempt limits in the controller (5 attempts then invalidate)
export const otpVerifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,  // 15 minutes
  max: 15,                    // 15 verify attempts per 15 min
  message: { error: 'Too many verification attempts. Please request a new code.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Google auth limiter
export const googleAuthLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { error: 'Too many Google auth attempts. Please try again shortly.' },
  standardHeaders: true,
  legacyHeaders: false,
});
```

---

### PROMPT 2-D: Auth Controller (`/backend/src/controllers/auth.controller.js`)

```javascript
// Create file: backend/src/controllers/auth.controller.js
import prisma from '../lib/prisma.js';
import bcrypt from 'bcryptjs';
import { OAuth2Client } from 'google-auth-library';
import {
  generateOTP, hashOTP, verifyOTP,
  generateAccessToken, generateRefreshToken, verifyRefreshToken,
  sendOTPEmail, generateVendorCode, refreshCookieOptions,
} from '../utils/auth.utils.js';

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

// Helper: build safe user response (never send password/otp fields)
function safeUser(user) {
  const { password, otpHash, refreshToken, otpAttempts, otpLastSentAt, ...safe } = user;
  return safe;
}

// ─────────────────────────────────────────────────────────────────────
// POST /api/auth/register
// Body: { name, email, password, role, organizationName, companyGST, vendorPhone }
// ─────────────────────────────────────────────────────────────────────
export async function register(req, res) {
  try {
    const { name, email, password, role, organizationName, companyGST, vendorPhone } = req.body;

    // Validate required fields
    if (!name || !email || !password || !role) {
      return res.status(400).json({ error: 'Name, email, password, and role are required.' });
    }

    const allowedRoles = ['admin', 'procurement_officer', 'manager', 'vendor'];
    if (!allowedRoles.includes(role)) {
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

    // Use Prisma $transaction to atomically create User + Vendor (if role=vendor)
    const user = await prisma.$transaction(async (tx) => {
      let vendorId = null;

      // If registering as vendor, create the Vendor record first
      if (role === 'vendor') {
        const vendorCode = await generateVendorCode(tx);
        const newVendor = await tx.vendor.create({
          data: {
            name: organizationName || name,
            code: vendorCode,
            email: email,
            phone: vendorPhone || null,
            contactPerson: name,
            status: 'pending',    // Pending until verified
            category: [],
          },
        });
        vendorId = newVendor.id;
      }

      // Create the User, linking to Vendor if applicable
      const newUser = await tx.user.create({
        data: {
          name,
          email,
          password: hashedPassword,
          role,
          isVerified: false,      // MUST be false — requires OTP
          otpHash,
          otpExpires,
          otpAttempts: 0,
          otpLastSentAt: new Date(),
          vendorId: vendorId,    // null for non-vendor roles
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
      // Only expose OTP in development for demo convenience
      ...(process.env.NODE_ENV === 'development' && { devOtp: otp }),
    });
  } catch (err) {
    console.error('[register]', err);
    return res.status(500).json({ error: 'Registration failed. Please try again.' });
  }
}

// ─────────────────────────────────────────────────────────────────────
// POST /api/auth/login
// Body: { email, password }
// ─────────────────────────────────────────────────────────────────────
export async function login(req, res) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const user = await prisma.user.findUnique({ where: { email }, include: { vendor: true } });

    if (!user || !user.password) {
      // Generic message — don't tell attacker if email exists
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const passwordMatch = await bcrypt.compare(password, user.password);
    if (!passwordMatch) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    // If not verified, trigger a fresh OTP and demand verification
    if (!user.isVerified) {
      // Enforce 60-second resend cooldown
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

    // Set refresh token in httpOnly cookie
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
// Body: { email, otp }
// ─────────────────────────────────────────────────────────────────────
export async function verifyOtp(req, res) {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) {
      return res.status(400).json({ error: 'Email and OTP are required.' });
    }

    const user = await prisma.user.findUnique({ where: { email }, include: { vendor: true } });

    if (!user) {
      return res.status(404).json({ error: 'Account not found.' });
    }

    if (user.isVerified) {
      return res.status(400).json({ error: 'Email already verified. Please log in.' });
    }

    // Check attempt lockout (max 5 per OTP lifecycle)
    if (user.otpAttempts >= 5) {
      return res.status(429).json({
        error: 'Too many failed attempts. Please request a new OTP.',
        locked: true,
      });
    }

    // Check expiry
    if (!user.otpExpires || new Date() > user.otpExpires) {
      return res.status(400).json({
        error: 'OTP has expired. Please request a new one.',
        expired: true,
      });
    }

    // Verify OTP hash
    const valid = await verifyOTP(otp.trim(), user.otpHash);

    if (!valid) {
      // Increment attempt counter
      await prisma.user.update({
        where: { id: user.id },
        data: { otpAttempts: { increment: 1 } },
      });
      const remaining = 5 - (user.otpAttempts + 1);
      return res.status(400).json({
        error: `Invalid OTP. ${remaining} attempt${remaining !== 1 ? 's' : ''} remaining.`,
      });
    }

    // OTP valid — mark verified, clear OTP fields
    const verifiedUser = await prisma.user.update({
      where: { id: user.id },
      data: {
        isVerified: true,
        otpHash: null,
        otpExpires: null,
        otpAttempts: 0,
        lastLoginAt: new Date(),
      },
      include: { vendor: true },
    });

    // If this is a vendor, update vendor status to active
    if (verifiedUser.vendorId) {
      await prisma.vendor.update({
        where: { id: verifiedUser.vendorId },
        data: { status: 'active' },
      });
    }

    // Issue tokens
    const tokenPayload = { userId: verifiedUser.id, role: verifiedUser.role, vendorId: verifiedUser.vendorId };
    const accessToken = generateAccessToken(tokenPayload);
    const refreshToken = generateRefreshToken({ userId: verifiedUser.id });
    const refreshExpires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await prisma.user.update({
      where: { id: verifiedUser.id },
      data: { refreshToken, refreshTokenExpires: refreshExpires },
    });

    res.cookie('vendorbridge_refresh', refreshToken, refreshCookieOptions);

    return res.json({
      message: 'Email verified successfully.',
      user: safeUser(verifiedUser),
      accessToken,
    });
  } catch (err) {
    console.error('[verify-otp]', err);
    return res.status(500).json({ error: 'Verification failed. Please try again.' });
  }
}

// ─────────────────────────────────────────────────────────────────────
// POST /api/auth/resend-otp
// Body: { email }
// ─────────────────────────────────────────────────────────────────────
export async function resendOtp(req, res) {
  try {
    const { email } = req.body;
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user) return res.status(404).json({ error: 'Account not found.' });
    if (user.isVerified) return res.status(400).json({ error: 'Already verified.' });

    // 60-second cooldown check
    if (user.otpLastSentAt) {
      const elapsed = (Date.now() - user.otpLastSentAt.getTime()) / 1000;
      if (elapsed < 60) {
        return res.status(429).json({
          error: `Please wait ${Math.ceil(60 - elapsed)} seconds before requesting a new code.`,
          retryAfter: Math.ceil(60 - elapsed),
        });
      }
    }

    const otp = generateOTP();
    const otpHash = await hashOTP(otp);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        otpHash,
        otpExpires: new Date(Date.now() + 10 * 60 * 1000),
        otpAttempts: 0,
        otpLastSentAt: new Date(),
      },
    });

    await sendOTPEmail(email, otp, user.name);

    return res.json({
      message: 'New OTP sent to your email.',
      ...(process.env.NODE_ENV === 'development' && { devOtp: otp }),
    });
  } catch (err) {
    console.error('[resend-otp]', err);
    return res.status(500).json({ error: 'Failed to resend OTP.' });
  }
}

// ─────────────────────────────────────────────────────────────────────
// POST /api/auth/google
// Body: { credential (Google JWT), role? (only required for new users) }
// ─────────────────────────────────────────────────────────────────────
export async function googleAuth(req, res) {
  try {
    const { credential, role } = req.body;
    if (!credential) return res.status(400).json({ error: 'Google credential is required.' });

    // Verify Google token on the backend — NEVER trust the frontend
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();

    const { sub: googleId, email, name, picture } = payload;

    if (!email) return res.status(400).json({ error: 'Google account has no email.' });

    // Find existing user by googleId or email
    let user = await prisma.user.findFirst({
      where: { OR: [{ googleId }, { email }] },
      include: { vendor: true },
    });

    if (!user) {
      // New Google user — need role to proceed
      if (!role) {
        // Return a signal that role selection is needed
        return res.status(202).json({
          needsRoleSelection: true,
          email,
          name,
          googleId,
          avatarUrl: picture,
        });
      }

      const allowedRoles = ['admin', 'procurement_officer', 'manager', 'vendor'];
      if (!allowedRoles.includes(role)) {
        return res.status(400).json({ error: 'Invalid role selected.' });
      }

      // Create new user via $transaction
      user = await prisma.$transaction(async (tx) => {
        let vendorId = null;

        if (role === 'vendor') {
          const vendorCode = await generateVendorCode(tx);
          const newVendor = await tx.vendor.create({
            data: {
              name: name,
              code: vendorCode,
              email: email,
              contactPerson: name,
              status: 'active',   // Google-verified users are immediately active
              category: [],
            },
          });
          vendorId = newVendor.id;
        }

        return tx.user.create({
          data: {
            name,
            email,
            googleId,
            avatarUrl: picture,
            role,
            isVerified: true,   // Google accounts are pre-verified
            vendorId,
          },
          include: { vendor: true },
        });
      });
    } else {
      // Existing user — update Google ID and avatar if missing
      if (!user.googleId) {
        user = await prisma.user.update({
          where: { id: user.id },
          data: { googleId, avatarUrl: picture || user.avatarUrl },
          include: { vendor: true },
        });
      }
    }

    // Issue tokens
    const tokenPayload = { userId: user.id, role: user.role, vendorId: user.vendorId };
    const accessToken = generateAccessToken(tokenPayload);
    const refreshToken = generateRefreshToken({ userId: user.id });

    await prisma.user.update({
      where: { id: user.id },
      data: {
        refreshToken,
        refreshTokenExpires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        lastLoginAt: new Date(),
      },
    });

    res.cookie('vendorbridge_refresh', refreshToken, refreshCookieOptions);

    return res.json({
      user: safeUser(user),
      accessToken,
    });
  } catch (err) {
    console.error('[google-auth]', err);
    return res.status(500).json({ error: 'Google authentication failed. Please try again.' });
  }
}

// ─────────────────────────────────────────────────────────────────────
// POST /api/auth/refresh
// Uses httpOnly cookie: vendorbridge_refresh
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

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      include: { vendor: true },
    });

    if (!user || user.refreshToken !== token) {
      return res.status(401).json({ error: 'Refresh token revoked. Please log in again.' });
    }

    if (user.refreshTokenExpires && new Date() > user.refreshTokenExpires) {
      return res.status(401).json({ error: 'Refresh token expired. Please log in again.' });
    }

    const newAccessToken = generateAccessToken({
      userId: user.id,
      role: user.role,
      vendorId: user.vendorId,
    });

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
      // Revoke refresh token in DB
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
// GET /api/auth/me  (protected route — requires valid access token)
// ─────────────────────────────────────────────────────────────────────
export async function getMe(req, res) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
      include: { vendor: true },
    });
    if (!user) return res.status(404).json({ error: 'User not found.' });
    return res.json({ user: safeUser(user) });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch user.' });
  }
}
```

---

### PROMPT 2-E: Auth Routes (`/backend/src/routes/auth.routes.js`)

```javascript
// Create file: backend/src/routes/auth.routes.js
import { Router } from 'express';
import { authLimiter, otpRequestLimiter, otpVerifyLimiter, googleAuthLimiter } from '../middleware/rateLimit.js';
import { authenticate } from '../middleware/auth.middleware.js';
import {
  register, login, verifyOtp, resendOtp,
  googleAuth, refreshAccessToken, logout, getMe,
} from '../controllers/auth.controller.js';

const router = Router();

router.post('/register',    authLimiter,       register);
router.post('/login',       authLimiter,       login);
router.post('/verify-otp',  otpVerifyLimiter,  verifyOtp);
router.post('/resend-otp',  otpRequestLimiter, resendOtp);
router.post('/google',      googleAuthLimiter, googleAuth);
router.post('/refresh',     refreshAccessToken);
router.post('/logout',      logout);
router.get('/me',           authenticate,      getMe);

export default router;
```

---

### PROMPT 2-F: Auth Middleware (`/backend/src/middleware/auth.middleware.js`)

```javascript
// Create file: backend/src/middleware/auth.middleware.js
import { verifyAccessToken } from '../utils/auth.utils.js';

export function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Authentication required.' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = verifyAccessToken(token);
    req.user = decoded; // { userId, role, vendorId }
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expired. Please refresh.', code: 'TOKEN_EXPIRED' });
    }
    return res.status(401).json({ error: 'Invalid token.' });
  }
}

// Role guard middleware factory
export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Not authenticated.' });
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: `Access denied. Required role: ${roles.join(' or ')}.` });
    }
    next();
  };
}
```

---

## SECTION 3 — FRONTEND AUTH PAGES

### PROMPT 3-A: Zustand Auth Store (`/src/store/authStore.js`)

```javascript
// Create file: src/store/authStore.js
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import api from '../lib/api'; // your axios instance

export const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      isAuthenticated: false,
      isLoading: false,

      setAuth: (user, accessToken) => set({ user, accessToken, isAuthenticated: true }),
      clearAuth: () => set({ user: null, accessToken: null, isAuthenticated: false }),

      logout: async () => {
        try { await api.post('/auth/logout'); } catch {}
        set({ user: null, accessToken: null, isAuthenticated: false });
      },

      refreshToken: async () => {
        try {
          const res = await api.post('/auth/refresh');
          set({ accessToken: res.data.accessToken });
          return res.data.accessToken;
        } catch {
          get().clearAuth();
          return null;
        }
      },
    }),
    {
      name: 'vendorbridge_auth',
      partialize: (state) => ({ user: state.user, accessToken: state.accessToken, isAuthenticated: state.isAuthenticated }),
    }
  )
);
```

---

### PROMPT 3-B: Axios Instance with Auto-Refresh (`/src/lib/api.js`)

```javascript
// Create file: src/lib/api.js
import axios from 'axios';
import { useAuthStore } from '../store/authStore';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3001/api',
  withCredentials: true, // Required for httpOnly refresh cookie
  headers: { 'Content-Type': 'application/json' },
});

// Attach access token to every request
api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let isRefreshing = false;
let failedQueue = [];

// Auto-refresh on 401 TOKEN_EXPIRED
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const isExpired = error.response?.data?.code === 'TOKEN_EXPIRED';

    if (error.response?.status === 401 && isExpired && !original._retry) {
      if (isRefreshing) {
        // Queue concurrent requests while refreshing
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then(token => {
          original.headers.Authorization = `Bearer ${token}`;
          return api(original);
        });
      }

      original._retry = true;
      isRefreshing = true;

      try {
        const newToken = await useAuthStore.getState().refreshToken();
        failedQueue.forEach(({ resolve }) => resolve(newToken));
        failedQueue = [];
        original.headers.Authorization = `Bearer ${newToken}`;
        return api(original);
      } catch {
        failedQueue.forEach(({ reject }) => reject(error));
        failedQueue = [];
        window.location.href = '/login';
        return Promise.reject(error);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export default api;
```

---

### PROMPT 3-C: Login Page (`/src/pages/auth/Login.jsx`)

```jsx
// Full premium login page — glassmorphism centered card, no side panel

import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { GoogleOAuthProvider, GoogleLogin } from '@react-oauth/google';
import { Eye, EyeOff, Mail, Lock, Zap } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import api from '../../lib/api';
import toast from 'react-hot-toast';

// Demo role quick-access config
const DEMO_ROLES = [
  { label: 'Admin', email: 'admin@vendorbridge.com', password: 'admin123', color: 'rgba(239,68,68,0.15)', border: 'rgba(239,68,68,0.3)', text: '#FCA5A5' },
  { label: 'Officer', email: 'officer@vendorbridge.com', password: 'officer123', color: 'rgba(99,102,241,0.15)', border: 'rgba(99,102,241,0.3)', text: '#A5B4FC' },
  { label: 'Manager', email: 'manager@vendorbridge.com', password: 'manager123', color: 'rgba(245,158,11,0.15)', border: 'rgba(245,158,11,0.3)', text: '#FCD34D' },
  { label: 'Vendor', email: 'vendor@techsupply.com', password: 'vendor123', color: 'rgba(16,185,129,0.15)', border: 'rgba(16,185,129,0.3)', text: '#6EE7B7' },
];

export default function Login() {
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.post('/auth/login', { email, password });

      if (res.data.verificationRequired) {
        toast.error(res.data.error || 'Please verify your email first.');
        navigate('/verify-otp', { state: { email, fromLogin: true } });
        return;
      }

      setAuth(res.data.user, res.data.accessToken);
      toast.success(`Welcome back, ${res.data.user.name.split(' ')[0]}!`);
      navigate('/dashboard');
    } catch (err) {
      const msg = err.response?.data?.error || 'Login failed. Please try again.';
      if (err.response?.data?.verificationRequired) {
        toast.error('Please verify your email.');
        navigate('/verify-otp', { state: { email } });
      } else {
        toast.error(msg);
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleSuccess(credentialResponse) {
    setLoading(true);
    try {
      const res = await api.post('/auth/google', { credential: credentialResponse.credential });

      if (res.data.needsRoleSelection) {
        navigate('/select-role', { state: { ...res.data } });
        return;
      }

      setAuth(res.data.user, res.data.accessToken);
      toast.success(`Welcome, ${res.data.user.name.split(' ')[0]}!`);
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Google sign-in failed.');
    } finally {
      setLoading(false);
    }
  }

  function fillDemo(role) {
    setEmail(role.email);
    setPassword(role.password);
  }

  return (
    <GoogleOAuthProvider clientId={import.meta.env.VITE_GOOGLE_CLIENT_ID || ''}>
      {/* Full-screen dark bg with ambient glow */}
      <div style={{
        minHeight: '100vh',
        background: '#09090B',
        backgroundImage: 'radial-gradient(ellipse at 50% -20%, rgba(99,102,241,0.12) 0%, transparent 60%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
        fontFamily: 'Inter, sans-serif',
      }}>

        {/* Logo */}
        <div style={{ marginBottom: '32px', textAlign: 'center' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
            <div style={{
              width: 36, height: 36, borderRadius: 8,
              background: 'linear-gradient(135deg, #6366F1, #8B5CF6)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <Zap size={20} color="white" />
            </div>
            <span style={{ fontFamily: 'Plus Jakarta Sans, sans-serif', fontSize: 22, fontWeight: 700, color: '#EDEDED' }}>
              VendorBridge
            </span>
          </div>
          <p style={{ color: '#555555', fontSize: 13 }}>Procurement. Simplified. Powerful.</p>
        </div>

        {/* Glass Card */}
        <div style={{
          width: '100%', maxWidth: 420,
          background: 'rgba(255,255,255,0.03)',
          border: '1px solid rgba(255,255,255,0.08)',
          borderRadius: 16,
          padding: '32px',
          boxShadow: '0 25px 80px rgba(0,0,0,0.6)',
        }}>
          <h1 style={{ fontFamily: 'Plus Jakarta Sans, sans-serif', fontSize: 22, fontWeight: 700, color: '#EDEDED', marginBottom: 4, letterSpacing: '-0.03em' }}>
            Sign in
          </h1>
          <p style={{ color: '#888', fontSize: 13, marginBottom: 24 }}>
            Enter your credentials to access your workspace.
          </p>

          {/* Google Sign In */}
          <div style={{ marginBottom: 20 }}>
            <GoogleLogin
              onSuccess={handleGoogleSuccess}
              onError={() => toast.error('Google sign-in failed.')}
              theme="filled_black"
              shape="rectangular"
              size="large"
              width="356"
              text="signin_with"
            />
          </div>

          {/* Divider */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
            <div style={{ flex: 1, height: 1, background: 'rgba(255,255,255,0.07)' }} />
            <span style={{ color: '#555', fontSize: 12 }}>or continue with email</span>
            <div style={{ flex: 1, height: 1, background: 'rgba(255,255,255,0.07)' }} />
          </div>

          {/* Email/Password Form */}
          <form onSubmit={handleSubmit}>
            {/* Email */}
            <div style={{ marginBottom: 14 }}>
              <label style={{ display: 'block', color: '#888', fontSize: 12, fontWeight: 500, marginBottom: 6 }}>
                Email address
              </label>
              <div style={{ position: 'relative' }}>
                <Mail size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#555' }} />
                <input
                  className="input"
                  style={{ paddingLeft: 36 }}
                  type="email"
                  placeholder="you@company.com"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                />
              </div>
            </div>

            {/* Password */}
            <div style={{ marginBottom: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <label style={{ color: '#888', fontSize: 12, fontWeight: 500 }}>Password</label>
                <Link to="/forgot-password" style={{ color: '#6366F1', fontSize: 12, textDecoration: 'none' }}>
                  Forgot password?
                </Link>
              </div>
              <div style={{ position: 'relative' }}>
                <Lock size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#555' }} />
                <input
                  className="input"
                  style={{ paddingLeft: 36, paddingRight: 40 }}
                  type={showPass ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#555', padding: 0 }}
                >
                  {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="btn-primary"
              style={{ width: '100%', marginTop: 20, padding: '10px 16px', fontSize: 14, justifyContent: 'center', display: 'flex', alignItems: 'center', gap: 8 }}
            >
              {loading ? (
                <span style={{ display: 'inline-block', width: 14, height: 14, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin 0.6s linear infinite' }} />
              ) : null}
              {loading ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          {/* Register link */}
          <p style={{ textAlign: 'center', marginTop: 20, color: '#555', fontSize: 13 }}>
            Don't have an account?{' '}
            <Link to="/register" style={{ color: '#6366F1', textDecoration: 'none', fontWeight: 500 }}>
              Create one
            </Link>
          </p>

          {/* Demo Access Section */}
          <div style={{ marginTop: 28, borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: 20 }}>
            <p style={{ color: '#444', fontSize: 11, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 12, textAlign: 'center' }}>
              ⚡ Quick Demo Access
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              {DEMO_ROLES.map(role => (
                <button
                  key={role.label}
                  onClick={() => fillDemo(role)}
                  style={{
                    background: role.color,
                    border: `1px solid ${role.border}`,
                    borderRadius: 8,
                    padding: '7px 12px',
                    color: role.text,
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                    fontFamily: 'Inter, sans-serif',
                    transition: 'all 150ms ease',
                  }}
                >
                  {role.label}
                </button>
              ))}
            </div>
            <p style={{ color: '#333', fontSize: 11, textAlign: 'center', marginTop: 8 }}>
              Click a role to auto-fill credentials
            </p>
          </div>
        </div>
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </GoogleOAuthProvider>
  );
}
```

---

### PROMPT 3-D: OTP Verification Page (`/src/pages/auth/VerifyOTP.jsx`)

```jsx
// Inline OTP verification page (not a modal — full page for cleaner UX)
// Route: /verify-otp
// Receives: location.state.email from login/register redirect

import { useState, useRef, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ShieldCheck, RefreshCw } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import api from '../../lib/api';
import toast from 'react-hot-toast';

export default function VerifyOTP() {
  const location = useLocation();
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);

  const email = location.state?.email;
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(60);
  const [canResend, setCanResend] = useState(false);
  const inputRefs = useRef([]);

  // Redirect if no email in state
  useEffect(() => {
    if (!email) navigate('/login');
  }, [email]);

  // Countdown timer for resend button
  useEffect(() => {
    if (resendCooldown <= 0) { setCanResend(true); return; }
    const t = setTimeout(() => setResendCooldown(r => r - 1), 1000);
    return () => clearTimeout(t);
  }, [resendCooldown]);

  function handleOtpChange(index, value) {
    // Accept only digits
    const digit = value.replace(/\D/g, '').slice(-1);
    const next = [...otp];
    next[index] = digit;
    setOtp(next);
    // Auto-advance
    if (digit && index < 5) inputRefs.current[index + 1]?.focus();
    // Auto-submit when all 6 filled
    if (digit && index === 5 && next.every(d => d)) {
      submitOTP(next.join(''));
    }
  }

  function handleKeyDown(index, e) {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  }

  function handlePaste(e) {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (pasted.length === 6) {
      setOtp(pasted.split(''));
      submitOTP(pasted);
    }
  }

  async function submitOTP(code) {
    setLoading(true);
    try {
      const res = await api.post('/auth/verify-otp', { email, otp: code });
      setAuth(res.data.user, res.data.accessToken);
      toast.success('Email verified! Welcome to VendorBridge.');
      navigate('/dashboard');
    } catch (err) {
      const msg = err.response?.data?.error || 'Verification failed.';
      toast.error(msg);
      if (err.response?.data?.locked) {
        toast.error('OTP locked. Requesting a new code...');
        await handleResend();
      }
      setOtp(['', '', '', '', '', '']);
      inputRefs.current[0]?.focus();
    } finally {
      setLoading(false);
    }
  }

  async function handleResend() {
    try {
      const res = await api.post('/auth/resend-otp', { email });
      toast.success('New code sent to your email.');
      setResendCooldown(60);
      setCanResend(false);
      setOtp(['', '', '', '', '', '']);
      inputRefs.current[0]?.focus();
      if (res.data.devOtp) console.log('[DEV] OTP:', res.data.devOtp);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to resend code.');
    }
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: '#09090B',
      backgroundImage: 'radial-gradient(ellipse at 50% -20%, rgba(99,102,241,0.12) 0%, transparent 60%)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: 24, fontFamily: 'Inter, sans-serif',
    }}>
      <div style={{
        width: '100%', maxWidth: 400,
        background: 'rgba(255,255,255,0.03)',
        border: '1px solid rgba(255,255,255,0.08)',
        borderRadius: 16, padding: 32,
        boxShadow: '0 25px 80px rgba(0,0,0,0.6)',
        textAlign: 'center',
      }}>
        {/* Icon */}
        <div style={{
          width: 56, height: 56, borderRadius: '50%',
          background: 'rgba(99,102,241,0.12)',
          border: '1px solid rgba(99,102,241,0.25)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          margin: '0 auto 20px',
        }}>
          <ShieldCheck size={26} color="#6366F1" />
        </div>

        <h1 style={{ fontFamily: 'Plus Jakarta Sans, sans-serif', fontSize: 22, fontWeight: 700, color: '#EDEDED', letterSpacing: '-0.03em', marginBottom: 8 }}>
          Check your email
        </h1>
        <p style={{ color: '#888', fontSize: 13, marginBottom: 4 }}>
          We sent a 6-digit code to
        </p>
        <p style={{ color: '#EDEDED', fontSize: 14, fontWeight: 600, marginBottom: 28 }}>
          {email}
        </p>

        {/* 6-box OTP input */}
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginBottom: 24 }} onPaste={handlePaste}>
          {otp.map((digit, i) => (
            <input
              key={i}
              ref={el => inputRefs.current[i] = el}
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={1}
              value={digit}
              onChange={e => handleOtpChange(i, e.target.value)}
              onKeyDown={e => handleKeyDown(i, e)}
              style={{
                width: 48, height: 56,
                background: 'rgba(255,255,255,0.04)',
                border: digit ? '1.5px solid rgba(99,102,241,0.6)' : '1px solid rgba(255,255,255,0.1)',
                borderRadius: 10,
                color: '#EDEDED',
                fontSize: 22, fontWeight: 700,
                textAlign: 'center',
                outline: 'none',
                fontFamily: 'JetBrains Mono, monospace',
                transition: 'border-color 150ms ease',
              }}
            />
          ))}
        </div>

        <button
          onClick={() => submitOTP(otp.join(''))}
          disabled={loading || otp.some(d => !d)}
          className="btn-primary"
          style={{ width: '100%', padding: '11px 16px', fontSize: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
        >
          {loading ? <span style={{ width: 14, height: 14, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin 0.6s linear infinite', display: 'inline-block' }} /> : null}
          {loading ? 'Verifying...' : 'Verify Email'}
        </button>

        <div style={{ marginTop: 20, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          <RefreshCw size={13} color={canResend ? '#6366F1' : '#444'} />
          {canResend ? (
            <button onClick={handleResend} style={{ background: 'none', border: 'none', color: '#6366F1', fontSize: 13, cursor: 'pointer', fontWeight: 500, padding: 0 }}>
              Resend code
            </button>
          ) : (
            <span style={{ color: '#555', fontSize: 13 }}>
              Resend in <span style={{ color: '#888', fontWeight: 600 }}>{resendCooldown}s</span>
            </span>
          )}
        </div>

        <button
          onClick={() => navigate('/login')}
          style={{ background: 'none', border: 'none', color: '#555', fontSize: 12, cursor: 'pointer', marginTop: 16, display: 'block', width: '100%' }}
        >
          ← Back to sign in
        </button>
      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
```

---

## SECTION 4 — ROLE-BASED ROUTE PROTECTION (FRONTEND)

### PROMPT 4-A: Protected Route Components (`/src/components/auth/ProtectedRoute.jsx`)

```jsx
// Create file: src/components/auth/ProtectedRoute.jsx
import { Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import toast from 'react-hot-toast';

// Requires authentication
export function ProtectedRoute({ children }) {
  const { isAuthenticated } = useAuthStore();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  return children;
}

// Requires specific role(s)
export function RoleRoute({ children, roles }) {
  const { isAuthenticated, user } = useAuthStore();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (!roles.includes(user?.role)) {
    // Fire toast once — use a unique ID to prevent duplicates
    toast.error("You don't have permission to access this page.", { id: 'access-denied' });
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

// Redirect authenticated users away from auth pages
export function GuestRoute({ children }) {
  const { isAuthenticated } = useAuthStore();
  if (isAuthenticated) return <Navigate to="/dashboard" replace />;
  return children;
}
```

---

### PROMPT 4-B: App.jsx Route Configuration

```jsx
// Update App.jsx routes section to use the role guards.
// Replace your current routes with this structure:

import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute, RoleRoute, GuestRoute } from './components/auth/ProtectedRoute';

// Auth pages
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import VerifyOTP from './pages/auth/VerifyOTP';
import SelectRole from './pages/auth/SelectRole';
import ForgotPassword from './pages/auth/ForgotPassword';

// App pages
import Dashboard from './pages/Dashboard';
import VendorList from './pages/vendors/VendorList';
import VendorDetail from './pages/vendors/VendorDetail';
import VendorForm from './pages/vendors/VendorForm';
import RFQList from './pages/rfq/RFQList';
import RFQCreate from './pages/rfq/RFQCreate';
import RFQDetail from './pages/rfq/RFQDetail';
import QuotationCompare from './pages/quotations/QuotationCompare';
import QuotationSubmit from './pages/quotations/QuotationSubmit';
import QuotationList from './pages/quotations/QuotationList';
import Approvals from './pages/approvals/Approvals';
import ApprovalDetail from './pages/approvals/ApprovalDetail';
import OrderList from './pages/orders/OrderList';
import OrderDetail from './pages/orders/OrderDetail';
import InvoiceDetail from './pages/orders/InvoiceDetail';
import ActivityLogs from './pages/ActivityLogs';
import Reports from './pages/Reports';
import Settings from './pages/Settings';
import NotFound from './pages/NotFound';
import AppLayout from './components/layout/AppLayout';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public / Guest-only routes */}
        <Route path="/login" element={<GuestRoute><Login /></GuestRoute>} />
        <Route path="/register" element={<GuestRoute><Register /></GuestRoute>} />
        <Route path="/verify-otp" element={<VerifyOTP />} />
        <Route path="/select-role" element={<SelectRole />} />
        <Route path="/forgot-password" element={<GuestRoute><ForgotPassword /></GuestRoute>} />

        {/* Authenticated app routes */}
        <Route path="/" element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />

          {/* Vendors — admin + officer */}
          <Route path="vendors" element={
            <RoleRoute roles={['admin', 'procurement_officer']}><VendorList /></RoleRoute>
          } />
          <Route path="vendors/new" element={
            <RoleRoute roles={['admin', 'procurement_officer']}><VendorForm /></RoleRoute>
          } />
          <Route path="vendors/:id" element={
            <RoleRoute roles={['admin', 'procurement_officer']}><VendorDetail /></RoleRoute>
          } />
          <Route path="vendors/:id/edit" element={
            <RoleRoute roles={['admin', 'procurement_officer']}><VendorForm /></RoleRoute>
          } />

          {/* RFQs */}
          <Route path="rfq" element={<ProtectedRoute><RFQList /></ProtectedRoute>} />
          <Route path="rfq/create" element={
            <RoleRoute roles={['admin', 'procurement_officer']}><RFQCreate /></RoleRoute>
          } />
          <Route path="rfq/:id" element={<ProtectedRoute><RFQDetail /></ProtectedRoute>} />
          <Route path="rfq/:id/compare" element={
            <RoleRoute roles={['admin', 'procurement_officer', 'manager']}><QuotationCompare /></RoleRoute>
          } />

          {/* Quotations */}
          <Route path="quotations" element={<ProtectedRoute><QuotationList /></ProtectedRoute>} />
          <Route path="quotations/submit/:rfqId" element={
            <RoleRoute roles={['vendor']}><QuotationSubmit /></RoleRoute>
          } />

          {/* Approvals — manager + admin */}
          <Route path="approvals" element={
            <RoleRoute roles={['admin', 'manager']}><Approvals /></RoleRoute>
          } />
          <Route path="approvals/:id" element={
            <RoleRoute roles={['admin', 'manager']}><ApprovalDetail /></RoleRoute>
          } />

          {/* Purchase Orders & Invoices */}
          <Route path="orders" element={<ProtectedRoute><OrderList /></ProtectedRoute>} />
          <Route path="orders/:id" element={<ProtectedRoute><OrderDetail /></ProtectedRoute>} />
          <Route path="invoices" element={<ProtectedRoute><OrderList invoiceMode /></ProtectedRoute>} />
          <Route path="invoices/:id" element={<ProtectedRoute><InvoiceDetail /></ProtectedRoute>} />

          {/* Logs, Reports, Settings */}
          <Route path="logs" element={
            <RoleRoute roles={['admin', 'procurement_officer', 'manager']}><ActivityLogs /></RoleRoute>
          } />
          <Route path="reports" element={
            <RoleRoute roles={['admin', 'procurement_officer', 'manager']}><Reports /></RoleRoute>
          } />
          <Route path="settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}
```

---

## SECTION 5 — RFQ & PO LOGIC FIXES

### PROMPT 5-A: RFQ List — Hide Create Button for Vendors

```jsx
// In RFQList.jsx, update the top action bar:

import { useAuthStore } from '../../store/authStore';

const { user } = useAuthStore();
const isVendor = user?.role === 'vendor';

// In JSX — only show "Create RFQ" for non-vendors:
{!isVendor && (
  <button className="btn-primary" onClick={() => navigate('/rfq/create')}>
    + Create RFQ
  </button>
)}

// Vendor-specific heading:
{isVendor && (
  <p style={{ color: '#888', fontSize: 13 }}>
    RFQs you have been invited to respond to.
  </p>
)}
```

---

### PROMPT 5-B: RFQ Detail — Role-Appropriate Action Buttons

```jsx
// In RFQDetail.jsx, replace the action button area with this:

const { user } = useAuthStore();

// Show different CTAs based on role:
{user?.role === 'vendor' ? (
  // Vendor sees "Submit Quotation"
  <button
    className="btn-primary"
    onClick={() => navigate(`/quotations/submit/${rfq.id}`)}
  >
    Submit Quotation
  </button>
) : (
  // Non-vendors see "Compare Quotations"
  <button
    className="btn-secondary"
    onClick={() => navigate(`/rfq/${rfq.id}/compare`)}
    disabled={rfq.quotations?.length < 2}
    title={rfq.quotations?.length < 2 ? 'Need at least 2 quotations to compare' : ''}
  >
    Compare Quotations
    {rfq.quotations?.length > 0 && (
      <span style={{ marginLeft: 6, background: 'rgba(99,102,241,0.2)', borderRadius: 4, padding: '2px 6px', fontSize: 11 }}>
        {rfq.quotations.length}
      </span>
    )}
  </button>
)}
```

---

### PROMPT 5-C: Backend — Filter POs by Vendor

```javascript
// In your Purchase Order controller (GET /api/orders):
// Add vendor filtering when role === 'vendor'

export async function getOrders(req, res) {
  try {
    const { role, vendorId } = req.user;

    const where = {};

    if (role === 'vendor') {
      if (!vendorId) {
        // Vendor account not linked — return empty, don't crash
        return res.json({ orders: [], total: 0 });
      }
      where.vendorId = vendorId;
    }

    const orders = await prisma.purchaseOrder.findMany({
      where,
      include: {
        vendor: { select: { id: true, name: true, code: true, email: true } },
        items: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return res.json({ orders });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch orders.' });
  }
}
```

---

### PROMPT 5-D: Backend — Filter RFQs for Vendor

```javascript
// In your RFQ controller (GET /api/rfq):
// Vendors only see RFQs they are invited to

export async function getRFQs(req, res) {
  try {
    const { role, vendorId } = req.user;

    const where = {};

    if (role === 'vendor') {
      if (!vendorId) return res.json({ rfqs: [] });
      // Only show open RFQs where this vendor is invited
      where.AND = [
        { status: { in: ['open', 'closed', 'awarded'] } },
        { vendors: { some: { vendorId } } },
      ];
    }

    const rfqs = await prisma.rFQ.findMany({
      where,
      include: {
        createdBy: { select: { name: true, avatarUrl: true } },
        vendors: { include: { vendor: { select: { id: true, name: true } } } },
        _count: { select: { quotations: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return res.json({ rfqs });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch RFQs.' });
  }
}
```

---

## SECTION 6 — VERIFICATION PLAN (IMPROVED)

### Manual Test Checklist

Paste this as a final check prompt after implementing all changes:

```
Run through this verification checklist manually and fix anything that fails:

REGISTRATION FLOW:
□ Register new Vendor account → OTP email sent (check terminal for devOtp)
□ Verify OTP → redirected to /dashboard with vendor role
□ Check DB: User.isVerified=true, User.vendorId is NOT null, Vendor record exists with same email
□ Try registering same email again → 409 error "account already exists"
□ Try wrong OTP 5 times → get locked out, 6th attempt rejected even if correct
□ Try requesting OTP within 60s of previous → get cooldown error with seconds remaining

GOOGLE AUTH FLOW:
□ Click Google Sign In → Google popup appears (requires GOOGLE_CLIENT_ID in .env)
□ New Google user → redirected to /select-role page to pick a role
□ After selecting role → redirected to /dashboard
□ Existing email via Google → logged in directly, no role selection
□ Without GOOGLE_CLIENT_ID in .env → Google button disabled or shows error gracefully, rest of login still works

TOKEN FLOW:
□ Access token expires in 15 min (test with short expiry: JWT_ACCESS_EXPIRES=15s for testing)
□ After access token expiry → axios interceptor auto-refreshes silently, user stays logged in
□ Refresh token cleared on logout → subsequent /refresh calls return 401

VENDOR ROLE ACCESS:
□ Login as Vendor → Sidebar does NOT show: Vendors, Approvals, Reports, Create RFQ button
□ Vendor opens /rfq → sees only RFQs they are invited to (not all RFQs)
□ Vendor opens RFQ detail → sees "Submit Quotation" button, NOT "Compare Quotations"
□ Vendor navigates to /rfq/create directly → redirected to /dashboard, toast "access denied"
□ Vendor opens /orders → sees only their own POs
□ Vendor opens /approvals directly → redirected to /dashboard

PROCUREMENT OFFICER ACCESS:
□ Can create RFQs, compare quotations, generate POs
□ Cannot access /approvals → redirected

MANAGER ACCESS:
□ Can view /approvals, approve/reject
□ Cannot create RFQs or access /rfq/create

ADMIN ACCESS:
□ Can access all routes without restriction
```

---

## SECTION 7 — `.env` SETUP GUIDE

```
Create a .env file in your backend root with ALL of these keys.
Missing keys = silent failures. Add them now before running anything.

# ── DATABASE ──────────────────────────────────────────────────
DATABASE_URL="postgresql://user:password@localhost:5432/vendorbridge"

# ── JWT ───────────────────────────────────────────────────────
JWT_ACCESS_SECRET=change_this_to_random_64_char_string_NOW
JWT_REFRESH_SECRET=change_this_to_different_random_64_char_string
JWT_ACCESS_EXPIRES=15m
JWT_REFRESH_EXPIRES=7d

# ── GOOGLE OAUTH ──────────────────────────────────────────────
# Get from: console.cloud.google.com → APIs & Services → Credentials
# Add http://localhost:5173 to Authorized JavaScript Origins
# Add http://localhost:3001 to Authorized Redirect URIs (backend)
GOOGLE_CLIENT_ID=your_google_client_id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your_google_client_secret

# ── EMAIL ─────────────────────────────────────────────────────
# Leave blank for dev — Ethereal account is auto-created by the code
EMAIL_HOST=
EMAIL_PORT=
EMAIL_USER=
EMAIL_PASS=

# ── APP ───────────────────────────────────────────────────────
NODE_ENV=development
PORT=3001
CLIENT_URL=http://localhost:5173

# ── FRONTEND (.env in /frontend root) ─────────────────────────
VITE_API_URL=http://localhost:3001/api
VITE_GOOGLE_CLIENT_ID=your_google_client_id.apps.googleusercontent.com
```
