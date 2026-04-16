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
        const { walletAddress, email, role } = req.body;

        const existingUser = await User.findOne({
            $or: [{ walletAddress }, { email }]
        });

        if (existingUser) {
            return res.status(400).json({ error: 'User already registered' });
        }

        if (!contract) {
            return res.status(500).json({ error: 'Smart contract not initialized' });
        }

        const receipt = await contract.methods.registerUser(email, role)
            .send({
                from: walletAddress,
                gas: 500000,
                gasPrice: await web3.eth.getGasPrice()
            });

        const user = new User({
            walletAddress,
            email,
            role,
            isApproved: false,
            isActive: true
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
                data: { walletAddress, email, role }
            });
        }

        if (transporter) {
            await sendAdminNotification(email, walletAddress);
        }

        res.json({
            success: true,
            message: 'Registration submitted. Awaiting admin approval.',
            transactionHash: receipt.transactionHash
        });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});


// ✅ Login User
router.post('/login', async (req, res) => {
    try {
        const { walletAddress } = req.body;

        const user = await User.findOne({ walletAddress });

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
                .isUserAuthorized(walletAddress)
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
                walletAddress,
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
                walletAddress,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;