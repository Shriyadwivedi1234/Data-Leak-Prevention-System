const express = require('express');
const router = express.Router();

const jwt = require('jsonwebtoken');

// Models
const User = require('../models/User');
const Notification = require('../models/Notification');

// Blockchain + Email (adjust paths if needed)
const { contract, web3 } = require('../services/blockchainService');
const { transporter, sendAdminNotification } = require('../services/emailService');


// ✅ Register User
router.post('/register', async (req, res) => {
    try {
        const { walletAddress, email, role, txHash } = req.body;

        // Validate wallet address format
        if (!web3.utils.isAddress(walletAddress)) {
            return res.status(400).json({ error: 'Invalid wallet address format' });
        }

        // Normalize address to checksum format
        const normalizedAddress = web3.utils.toChecksumAddress(walletAddress);

        const existingUser = await User.findOne({
            $or: [{ walletAddress: normalizedAddress }, { email }]
        });

        if (existingUser) {
            return res.status(400).json({ error: 'User already registered' });
        }

        // Verify blockchain transaction if provided
        let blockchainVerified = false;
        if (txHash && contract) {
            try {
                const receipt = await web3.eth.getTransactionReceipt(txHash);
                if (receipt && receipt.status) {
                    blockchainVerified = true;
                }
            } catch (err) {
                console.log('Could not verify blockchain transaction:', err.message);
            }
        }

        const user = new User({
            walletAddress: normalizedAddress,
            email,
            role,
            isApproved: false,
            isActive: true,
            blockchainVerified
        });

        await user.save();

        const adminUser = await User.findOne({ role: 'admin', isActive: true });

        if (adminUser) {
            await Notification.create({
                recipientAddress: adminUser.walletAddress,
                type: 'user_approval',
                title: 'New User Registration',
                message: `${email} has requested access`,
                priority: 'high',
                data: { walletAddress: normalizedAddress, email, role }
            });
        }

        if (transporter) {
            await sendAdminNotification(email, normalizedAddress);
        }

        res.json({
            success: true,
            message: 'Registration submitted. Awaiting admin approval.',
            blockchainVerified
        });

    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({ error: error.message });
    }
});


// ✅ Login User
router.post('/login', async (req, res) => {
    try {
        const { walletAddress } = req.body;

        // Validate and normalize wallet address
        if (!web3.utils.isAddress(walletAddress)) {
            return res.status(400).json({ error: 'Invalid wallet address format' });
        }
        const normalizedAddress = web3.utils.toChecksumAddress(walletAddress);

        const user = await User.findOne({ walletAddress: normalizedAddress });

        if (!user) {
            return res.status(404).json({
                error: 'User not registered. Please register first.'
            });
        }

        if (!user.isApproved || !user.isActive) {
            return res.status(403).json({
                error: 'User not approved or inactive.'
            });
        }

        if (contract) {
            const isAuthorized = await contract.methods
                .isUserAuthorized(normalizedAddress)
                .call();

            if (!isAuthorized) {
                return res.status(403).json({
                    error: 'Blockchain authorization failed.'
                });
            }
        }

        user.lastLogin = new Date();
        await user.save();

        const token = jwt.sign(
            {
                walletAddress: normalizedAddress,
                role: user.role,
                email: user.email
            },
            process.env.JWT_SECRET || 'your-secret-key',
            { expiresIn: '24h' }
        );

        res.json({
            success: true,
            token,
            user: {
                walletAddress: normalizedAddress,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;