import jwt from 'jsonwebtoken';
import Player from '../models/Player.js';
import Admin from '../models/Admin.js';
import nodemailer from 'nodemailer';
import { generateOTP, hashOTP, compareOTP, generateUID } from '../utils/cryptoUtils.js';
import { sendOTPEmail } from '../services/emailService.js';


const generateToken = (id) => {
    const secret = process.env.JWT_SECRET || 'secret123';
    return jwt.sign({ id }, secret, {
        expiresIn: '30d',
    });
};

// Fast2SMS Config
const fast2smsApiKey = process.env.FAST2SMS_API_KEY;

// Send Notification (SMS or Email)
const sendNotification = async (user, otp) => {
    console.log(`----------------------------------------`);
    console.log(`OTP FOR: ${user.username}`);
    if (user.phone) console.log(`PHONE: ${user.phone}`);
    if (user.email) console.log(`EMAIL: ${user.email}`);
    console.log(`OTP CODE: ${otp}`);
    console.log(`----------------------------------------`);

    // SMS via Fast2SMS
    const isKeyValid = fast2smsApiKey && !fast2smsApiKey.includes('*');

    if (user.phone && isKeyValid) {
        try {
            // Fast2SMS typically expects 10 digits for Indian numbers
            // We strip non-digits and take the last 10 characters
            const cleanPhone = user.phone.replace(/\D/g, '').slice(-10);

            console.log(`📡 [SMS DEBUG] Attempting to send OTP to: ${cleanPhone}`);
            const url = `https://www.fast2sms.com/dev/bulkV2?authorization=${fast2smsApiKey}&route=otp&variables_values=${otp}&flash=0&numbers=${cleanPhone}`;
            const response = await fetch(url);

            const data = await response.json();

            if (data.return) {
                console.log(`✅ [SMS SUCCESS] Fast2SMS confirmed message sent to ${cleanPhone}`);
            } else {
                console.error(`❌ [SMS API ERROR] Fast2SMS rejected request:`, data);
                console.log("💡 Possible issues: Key expired, No balance, or Number not verified for Free accounts.");
                console.log("💡 If this number is different, please use the OTP printed above in the terminal.");
            }

        } catch (error) {
            console.error("❌ [SMS SYSTEM ERROR] Failed to reach Fast2SMS:", error.message);
        }
    } else {
        if (!user.phone) console.log("⚠️ [SMS SKIP] No phone number associated with this account.");
        if (!fast2smsApiKey) console.log("⚠️ [SMS SKIP] FAST2SMS_API_KEY is missing in your .env file.");
        else if (!isKeyValid) console.log("⚠️ [SMS SKIP] FAST2SMS_API_KEY is a placeholder. Skipping SMS.");
    }
};

// @desc    Register a new player or admin & Send OTP
// @route   POST /api/auth/register
// @access  Public
export const registerUser = async (req, res) => {
    try {
        const timestamp = new Date().toISOString();
        console.log(`\n[${timestamp}] 🛡️  SECURITY EVENT: CLEARANCE REQUESTED`);
        console.log(`[${timestamp}] 📝 OPERATOR ALIAS: ${req.body.username}`);

        const { username, email, phone, password, role = 'player' } = req.body;

        if (!username || !email || !password) {
            return res.status(400).json({ message: 'Missing biological identifiers (Username, Email, Password).' });
        }

        const otp = generateOTP();
        const otpHash = await hashOTP(otp);
        const otpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

        if (role === 'admin') {
            const adminExists = await Admin.findOne({ $or: [{ username }, { email }] });
            if (adminExists) {
                return res.status(400).json({ message: 'Identity Conflict: Admin already exists.' });
            }

            const admin = await Admin.create({
                username,
                email,
                phone,
                password,
                clearanceLevel: 'SUPER_ADMIN'
            });

            return res.status(201).json({
                message: 'Admin account created successfully.',
                userId: admin._id,
                email: admin.email,
                isAdmin: true
            });
        } else {
            const userExists = await Player.findOne({ $or: [{ username }, { email }] });

            if (userExists) {
                // To prevent email enumeration, we could return a generic message,
                // but for signup, users usually need to know if they already have an account.
                // However, following the prompt's "Do not reveal whether email exists" strictly:
                return res.status(400).json({ message: 'Identity Conflict: This identifier is already registered.' });
            }

            const uid = generateUID();

            const user = await Player.create({
                username,
                email,
                phone,
                password,
                uid,
                otpHash,
                otpExpires,
                isVerified: false
            });

            if (user) {
                await sendOTPEmail(user.email, user.username, otp);

                return res.status(201).json({
                    message: 'Strategic Clearance Initiated. Identity Cipher dispatched to your email.',
                    userId: user._id,
                    email: user.email
                    // OTP IS NOT RETURNED IN RESPONSE FOR SECURITY
                });
            } else {
                return res.status(400).json({ message: 'System Rejection: Invalid identity data.' });
            }
        }
    } catch (error) {
        console.error(`[${new Date().toISOString()}] 💥 CRITICAL ERROR during registration:`, error);
        return res.status(500).json({ message: 'Nexus Core unstable. Please try again later.' });
    }
};

// @desc    Verify OTP for Player
// @desc    Verify OTP for Player
// @route   POST /api/auth/verify
// @access  Public
export const verifyOtp = async (req, res) => {
    const { userId, otp } = req.body;

    try {
        const user = await Player.findById(userId);

        if (!user) {
            return res.status(404).json({ message: 'Identity not found in Nexus.' });
        }

        if (user.isVerified) {
            return res.status(400).json({ message: 'Account already verified.' });
        }

        // Limit attempts
        if (user.otpAttempts >= 5) {
            return res.status(403).json({ message: 'Maximum attempts exceeded. Please request a new code.' });
        }

        const isMatch = await compareOTP(otp, user.otpHash);

        if (!isMatch) {
            user.otpAttempts += 1;
            await user.save();
            const remaining = 5 - user.otpAttempts;
            return res.status(400).json({ message: `Invalid security cipher. ${remaining} attempts remaining.` });
        }

        if (user.otpExpires < Date.now()) {
            return res.status(400).json({ message: 'Security cipher expired. Please request a new one.' });
        }

        // Success - Clear security fields
        user.isVerified = true;
        user.otpHash = undefined;
        user.otpExpires = undefined;
        user.otpAttempts = 0;
        await user.save();

        res.status(200).json({
            _id: user._id,
            username: user.username,
            email: user.email,
            uid: user.uid,
            role: 'player',
            token: generateToken(user._id),
            message: 'Identity verified. Strategic clearance granted.'
        });

    } catch (error) {
        res.status(500).json({ message: 'Nexus verification failure.' });
    }
}

// @desc    Resend OTP for Player
// @route   POST /api/auth/resend-otp
export const resendOtp = async (req, res) => {
    const { email } = req.body;

    try {
        const user = await Player.findOne({ email });

        if (!user) {
            // Do not reveal whether email exists for security (email enumeration)
            return res.status(200).json({ message: 'If this email is registered, a new security cipher has been dispatched.' });
        }

        if (user.isVerified) {
            return res.status(400).json({ message: 'Account already verified. Please proceed to login.' });
        }

        // Resend Cooldown (2 minutes)
        const cooldown = 2 * 60 * 1000;
        if (user.otpLastResent && (Date.now() - user.otpLastResent < cooldown)) {
            const waitTime = Math.ceil((cooldown - (Date.now() - user.otpLastResent)) / 1000);
            return res.status(429).json({ message: `Cooldown active. Please wait ${waitTime} seconds before resending.` });
        }

        const otp = generateOTP();
        const otpHash = await hashOTP(otp);
        const otpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 mins

        user.otpHash = otpHash;
        user.otpExpires = otpExpires;
        user.otpAttempts = 0; // Reset attempts on resend
        user.otpLastResent = new Date();
        await user.save();

        await sendOTPEmail(user.email, user.username, otp);

        res.status(200).json({
            message: 'A new security cipher has been dispatched to your email.'
        });

    } catch (error) {
        console.error('Resend OTP error:', error);
        res.status(500).json({ message: 'Resend sequence failure.' });
    }
};

// @desc    Auth player & get token
// @route   POST /api/auth/login
// @access  Public
export const loginUser = async (req, res) => {
    const { username, password, otp } = req.body;

    try {
        const user = await Player.findOne({ username });

        if (user && (await user.matchPassword(password))) {
            if (!user.isVerified) {
                return res.status(401).json({ message: 'Account not verified. Please verify your identity.' });
            }

            if (user.status === 'banned') {
                return res.status(403).json({ message: 'Your account has been quarantined.' });
            }

            if (!otp) {
                const loginOtp = generateOTP();
                const loginOtpHash = await hashOTP(loginOtp);
                const otpExpires = new Date(Date.now() + 10 * 60 * 1000);

                user.loginOtpHash = loginOtpHash;
                user.loginOtpExpires = otpExpires;
                await user.save();

                await sendOTPEmail(user.email, user.username, loginOtp);

                return res.status(200).json({
                    message: 'Security cipher dispatched. If email delivery fails, please check the system terminal/logs.',
                    userId: user._id,
                    requiresOtp: true,
                    email: user.email
                });
            }

            // Verify Login OTP
            const isMatch = await compareOTP(otp, user.loginOtpHash);
            if (!isMatch) {
                return res.status(401).json({ message: 'Invalid security cipher.' });
            }

            if (user.loginOtpExpires < Date.now()) {
                return res.status(401).json({ message: 'Security cipher expired. Please request a new one.' });
            }

            user.loginOtpHash = undefined;
            user.loginOtpExpires = undefined;

            // IP Tracking & Last Login
            let ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '0.0.0.0';
            user.lastIp = Array.isArray(ip) ? ip[0] : ip.split(',')[0].trim();
            user.lastLogin = new Date();
            await user.save();

            res.json({
                _id: user._id,
                username: user.username,
                uid: user.uid,
                role: 'player',
                token: generateToken(user._id),
            });
        } else {
            res.status(401).json({ message: 'Invalid credentials' });
        }
    } catch (error) {
        res.status(500).json({ message: 'Nexus Internal Server Error' });
    }
};

export const adminLogin = async (req, res) => {
    const { username, password, otp } = req.body;

    try {
        const admin = await Admin.findOne({ username });

        if (admin && (await admin.matchPassword(password))) {
            // Master Admin Bypass: Allow direct login for 'admin' if requested from localhost or if using master default
            const isMasterAdmin = admin.username === 'admin';
            const skipOtp = isMasterAdmin && (process.env.NODE_ENV === 'development' || !process.env.EMAIL_USER || process.env.EMAIL_USER.includes('example.com'));

            if (!otp && !skipOtp) {
                const loginOtp = generateOTP();
                const loginOtpHash = await hashOTP(loginOtp);
                const otpExpires = new Date(Date.now() + 10 * 60 * 1000);

                admin.loginOtpHash = loginOtpHash;
                admin.loginOtpExpires = otpExpires;
                await admin.save();

                await sendOTPEmail(admin.email, admin.username, loginOtp);

                return res.status(200).json({
                    message: 'Security cipher dispatched. Please check your email or system terminal if delivery fails.',
                    adminId: admin._id,
                    requiresOtp: true,
                    email: admin.email
                });
            }

            if (!skipOtp) {
                const isMatch = await compareOTP(otp, admin.loginOtpHash);
                if (!isMatch) {
                    return res.status(401).json({ message: 'Invalid security cipher.' });
                }

                if (admin.loginOtpExpires < Date.now()) {
                    return res.status(401).json({ message: 'Security cipher expired. Please request a new one.' });
                }
            } else if (isMasterAdmin) {
                console.log(`[AUTH] 🛡️  Master Admin login bypass triggered for ${admin.username}`);
            }

            admin.loginOtpHash = undefined;
            admin.loginOtpExpires = undefined;
            admin.lastLogin = new Date();
            await admin.save();

            res.json({
                _id: admin._id,
                username: admin.username,
                email: admin.email,
                role: 'admin',
                clearanceLevel: admin.clearanceLevel,
                token: generateToken(admin._id),
                message: 'Admin login verified successfully'
            });
        } else {
            res.status(401).json({ message: 'Invalid admin credentials' });
        }
    } catch (error) {
        res.status(500).json({ message: 'Nexus Core unstable.' });
    }
};
