const express = require('express');
const router = express.Router();

// ✅ IMPORT REQUIRED THINGS
const authenticateToken = require('../middleware/auth'); // adjust path
const User = require('../models/User');
const Notification = require('../models/Notification');

// Get Pending Approvals
router.get('/pending-approvals', authenticateToken, async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Admin access required' });
        }

        const pendingUsers = await User.find({
            isApproved: false,
            isActive: true
        }).sort({ registeredAt: -1 });

        res.json({
            success: true,
            pendingUsers: pendingUsers.map(u => ({
                address: u.walletAddress,
                email: u.email,
                role: u.role,
                registeredAt: u.registeredAt
            }))
        });
    } catch (error) {
        console.error('Pending approvals error:', error.message);
        res.status(500).json({ error: error.message });
    }
});

// Approve User
router.post('/approve-user', authenticateToken, async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Admin access required' });
        }

        const { userAddress } = req.body;

        // Update MongoDB
        const user = await User.findOneAndUpdate(
            { walletAddress: userAddress },
            {
                isApproved: true,
                approvedAt: new Date(),
                approvedBy: req.user.walletAddress
            },
            { new: true }
        );

        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        console.log('✅ User approved:', userAddress);

        await Notification.create({
            recipientAddress: userAddress,
            type: 'user_approval',
            title: 'Account Approved',
            message: 'Your account has been approved. You can now login.',
            priority: 'high'
        });

        res.json({
            success: true,
            message: 'User approved successfully'
        });

    } catch (error) {
        console.error('Approval error:', error.message);
        res.status(500).json({ error: error.message });
    }
});

// Get All Users
router.get('/users', authenticateToken, async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Admin access required' });
        }

        const users = await User.find({}).sort({ registeredAt: -1 });

        res.json({
            success: true,
            users: users.map(u => ({
                address: u.walletAddress,
                email: u.email,
                role: u.role,
                isApproved: u.isApproved,
                isActive: u.isActive,
                registeredAt: u.registeredAt,
                lastLogin: u.lastLogin
            }))
        });

    } catch (error) {
        console.error('Get users error:', error.message);
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;