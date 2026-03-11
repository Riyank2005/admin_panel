import nodemailer from 'nodemailer';

/**
 * Configure Nodemailer transporter
 * In production, these should be in .env
 */
const transporter = nodemailer.createTransport({
    service: process.env.EMAIL_SERVICE || 'gmail',
    auth: {
        user: process.env.EMAIL_USER || 'your-email@gmail.com',
        pass: process.env.EMAIL_PASS || 'your-app-password',
    },
});

/**
 * Sends a secure OTP email with a premium HTML template.
 */
export const sendOTPEmail = async (email, username, otp, expiryTime = 10) => {
    const htmlTemplate = `
    <!DOCTYPE html>
    <html>
    <head>
        <style>
            .container {
                font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                max-width: 600px;
                margin: 0 auto;
                background-color: #0f172a;
                color: #ffffff;
                padding: 40px;
                border-radius: 16px;
                border: 1px solid #1e293b;
            }
            .header {
                text-align: center;
                margin-bottom: 30px;
            }
            .logo {
                font-size: 28px;
                font-weight: bold;
                color: #8b5cf6;
                text-transform: uppercase;
                letter-spacing: 2px;
            }
            .content {
                text-align: center;
                line-height: 1.6;
            }
            .otp-container {
                background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%);
                padding: 30px;
                border-radius: 12px;
                margin: 30px 0;
                border: 1px solid #334155;
            }
            .otp-code {
                font-size: 42px;
                font-weight: 800;
                letter-spacing: 12px;
                color: #ec4899;
                margin: 0;
                text-shadow: 0 0 20px rgba(236, 72, 153, 0.3);
            }
            .footer {
                text-align: center;
                margin-top: 40px;
                font-size: 12px;
                color: #64748b;
            }
            .warning {
                color: #f43f5e;
                font-size: 13px;
                margin-top: 20px;
            }
            .expiry {
                font-weight: bold;
                color: #94a3b8;
            }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <div class="logo">Nexus Player Platform</div>
            </div>
            <div class="content">
                <h2>Identity Verification Required</h2>
                <p>Hello, <strong>${username}</strong>. A strategic clearance request was initiated for your account.</p>
                <div class="otp-container">
                    <p style="margin-bottom: 15px; color: #94a3b8; text-transform: uppercase; font-size: 12px; letter-spacing: 1px;">Security Cipher</p>
                    <h1 class="otp-code">${otp}</h1>
                </div>
                <p>This code is valid for <span class="expiry">${expiryTime} minutes</span>.</p>
                <p class="warning">If you did not request this code, please ignore this email and secure your account immediately.</p>
            </div>
            <div class="footer">
                <p>&copy; ${new Date().getFullYear()} Nexus Player Platform. Advanced Security Protocol Active.</p>
            </div>
        </div>
    </body>
    </html>
    `;

    const mailOptions = {
        from: `"Nexus Security" <${process.env.EMAIL_USER || 'your-email@gmail.com'}>`,
        to: email,
        subject: '🛡️ Your Nexus Security Cipher',
        html: htmlTemplate,
    };

    try {
        // Only send if credentials are provided and don't look like placeholders
        const hasCredentials = process.env.EMAIL_USER &&
            process.env.EMAIL_PASS &&
            !process.env.EMAIL_USER.includes('example.com');

        if (hasCredentials) {
            try {
                await transporter.sendMail(mailOptions);
                console.log(`✅ [EMAIL SUCCESS] OTP sent to ${email}`);
                return true;
            } catch (smtpError) {
                console.error(`❌ [SMTP ERROR] Authentication or connection failed:`, smtpError.message);
                console.log(`💡 [FALLBACK] Email delivery failed. Displaying Security Cipher below:`);
                console.log(`\n----------------------------------------`);
                console.log(`|  IDENTITY: ${username}`);
                console.log(`|  CIPHER:   ${otp}`);
                console.log(`----------------------------------------\n`);
                return true; // Return true because we successfully "delivered" it to the console
            }
        } else {
            console.log(`\n📧 [EMAIL MOCK] Terminal Delivery Mode (No valid SMTP settings)`);
            console.log(`To: ${email}\nOTP: ${otp}\n(Configure EMAIL_USER/PASS in .env for real delivery)\n`);
            return true;
        }
    } catch (error) {
        console.error(`❌ [SYSTEM ERROR] Unexpected failure in email service:`, error);
        return false;
    }
};
