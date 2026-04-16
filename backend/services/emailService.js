const nodemailer = require('nodemailer');

let transporter;

// Setup transporter
if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
    transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS
        }
    });
    console.log('✅ Email service configured');
} else {
    console.log('⚠️ Email not configured');
}

// ==============================
// EMAIL FUNCTIONS
// ==============================
// =====================================================
// HELPER FUNCTIONS
// =====================================================

async function sendAdminNotification(userEmail, walletAddress) {
    if (!transporter) return;
    
    try {
        const mailOptions = {
            from: process.env.EMAIL_USER,
            to: process.env.ADMIN_EMAIL,
            subject: 'New User Registration Pending Approval',
            html: `
                <h3>New User Registration</h3>
                <p><strong>Email:</strong> ${userEmail}</p>
                <p><strong>Wallet Address:</strong> ${walletAddress}</p>
                <p>Please login to the admin dashboard to approve this user.</p>
            `
        };
        
        await transporter.sendMail(mailOptions);
        console.log('✅ Admin notification sent');
    } catch (error) {
        console.error('Email error:', error.message);
    }
}

async function sendApprovalEmail(userEmail) {
    if (!transporter) return;
    
    try {
        const mailOptions = {
            from: process.env.EMAIL_USER,
            to: userEmail,
            subject: 'Account Approved - DLP System',
            html: `
                <h3>Your account has been approved!</h3>
                <p>You can now login to the DLP system.</p>
            `
        };
        
        await transporter.sendMail(mailOptions);
        console.log('✅ Approval email sent');
    } catch (error) {
        console.error('Email error:', error.message);
    }
}

async function sendDownloadNotification(userEmail, fileName) {
    if (!transporter) return;
    
    try {
        const mailOptions = {
            from: process.env.EMAIL_USER,
            to: process.env.ADMIN_EMAIL,
            subject: 'File Download Alert',
            html: `
                <h3>File Download Notification</h3>
                <p><strong>User:</strong> ${userEmail}</p>
                <p><strong>File:</strong> ${fileName}</p>
                <p><strong>Time:</strong> ${new Date().toLocaleString()}</p>
            `
        };
        
        await transporter.sendMail(mailOptions);
        console.log('✅ Download notification sent');
    } catch (error) {
        console.error('Email error:', error.message);
    }
}


// EXPORT EVERYTHING
module.exports = {
    sendAdminNotification,
    sendApprovalEmail,
    sendDownloadNotification
};