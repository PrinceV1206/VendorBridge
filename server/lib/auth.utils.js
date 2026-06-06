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

  try {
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
  } catch (emailErr) {
    console.error('Failed to send OTP email. If in dev, this might be an Ethereal error:', emailErr.message);
    // In dev, we can continue since the OTP is sent back in the API response anyway
    if (process.env.NODE_ENV !== 'development') {
      throw new Error('Could not send email');
    }
  }
}

// ─── VENDOR CODE GENERATOR ───────────────────────────────────
export async function generateVendorCode(prisma) {
  const count = await prisma.vendor.count();
  return `VND-${String(count + 1).padStart(4, '0')}`;
}
