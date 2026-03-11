import crypto from 'crypto';
import bcrypt from 'bcryptjs';

/**
 * Generates a cryptographically secure 6-digit numeric OTP.
 */
export const generateOTP = () => {
    return Math.floor(100000 + crypto.randomInt(0, 900000)).toString();
};

/**
 * Hashes an OTP using bcrypt for secure storage.
 */
export const hashOTP = async (otp) => {
    const salt = await bcrypt.genSalt(10);
    return await bcrypt.hash(otp, salt);
};

/**
 * Compares a plain OTP with a hashed OTP.
 */
export const compareOTP = async (otp, hashedOtp) => {
    return await bcrypt.compare(otp, hashedOtp);
};

/**
 * Generates a unique readable UID (e.g. NX-A1B2C3)
 */
export const generateUID = () => {
    return 'NX-' + crypto.randomBytes(3).toString('hex').toUpperCase();
};
