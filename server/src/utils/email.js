const nodemailer = require('nodemailer');

const sendEmail = async (options) => {
  let transporter;

  // If EMAIL_HOST is provided and is NOT smtp.gmail.com, use custom SMTP settings.
  // Otherwise, default to the optimized Gmail service transporter.
  if (process.env.EMAIL_HOST && process.env.EMAIL_HOST !== 'smtp.gmail.com') {
    transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST,
      port: parseInt(process.env.EMAIL_PORT, 10) || 587,
      secure: process.env.EMAIL_SECURE === 'true',
      auth: {
        user: process.env.EMAIL_USERNAME,
        pass: process.env.EMAIL_PASSWORD,
      },
    });
  } else {
    // Verified working shortcut for Gmail to prevent 'Unexpected socket close' issues
    transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USERNAME,
        pass: process.env.EMAIL_PASSWORD,
      },
    });
  }

  // 2. Define the email options
  const mailOptions = {
    from: process.env.EMAIL_FROM || `CodeCombat Arena <${process.env.EMAIL_USERNAME}>`,
    to: options.email,
    subject: options.subject,
    html: options.html,
  };

  // 3. Actually send the email
  await transporter.sendMail(mailOptions);
};

const getOTPHTMLTemplate = (otp) => `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #0f172a; color: #f8fafc; margin: 0; padding: 0; }
    .container { max-width: 600px; margin: 40px auto; background-color: #1e293b; padding: 40px; border-radius: 12px; border: 1px solid #334155; text-align: center; }
    .logo { width: 64px; height: 64px; margin-bottom: 20px; }
    h1 { color: #fff; font-size: 24px; margin-bottom: 10px; }
    p { color: #94a3b8; font-size: 16px; line-height: 1.5; margin-bottom: 30px; }
    .otp-box { background: linear-gradient(135deg, #8b5cf6 0%, #3b82f6 100%); padding: 2px; border-radius: 12px; display: inline-block; margin-bottom: 30px; }
    .otp-inner { background-color: #0f172a; padding: 20px 40px; border-radius: 10px; font-size: 36px; font-weight: bold; letter-spacing: 8px; color: #fff; }
    .warning { font-size: 14px; color: #ef4444; margin-top: 20px; }
    .footer { margin-top: 40px; font-size: 12px; color: #64748b; border-top: 1px solid #334155; padding-top: 20px; }
  </style>
</head>
<body>
  <div class="container">
    <h1>Password Reset Request</h1>
    <p>We received a request to reset your password. Use the verification code below to securely change your password.</p>
    
    <div class="otp-box">
      <div class="otp-inner">${otp}</div>
    </div>
    
    <p>This code will expire in <strong>10 minutes</strong>.</p>
    
    <p class="warning">If you did not request a password reset, please ignore this email or contact support immediately.</p>
    
    <div class="footer">
      <p>CodeCombat Arena Security Team<br>
      © ${new Date().getFullYear()} CodeCombat Arena. All rights reserved.</p>
    </div>
  </div>
</body>
</html>
`;

module.exports = { sendEmail, getOTPHTMLTemplate };
