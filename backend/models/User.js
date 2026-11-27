// User Schema
const mongoose = require('mongoose');
const userSchema = new mongoose.Schema({
    walletAddress: {
        type: String,
        required: true,
        unique: true,
        match: /^0x[a-fA-F0-9]{40}$/
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true
    },
    role: {
        type: String,
        required: true,
        enum: ['admin', 'manager', 'employee'],
        default: 'employee'
    },
    isApproved: {
        type: Boolean,
        default: false
    },
    isActive: {
        type: Boolean,
        default: true
    },
    registeredAt: {
        type: Date,
        default: Date.now
    },
    approvedAt: Date,
    approvedBy: String,
    lastLogin: Date,
    blockchainVerified: {
        type: Boolean,
        default: false
    },
    profile: {
        firstName: String,
        lastName: String,
        department: String,
        phoneNumber: String
    }
}, { timestamps: true });

// Indexes
userSchema.index({ walletAddress: 1 });
userSchema.index({ email: 1 });
userSchema.index({ role: 1 });
userSchema.index({ isApproved: 1, isActive: 1 });
userSchema.index({ registeredAt: -1 })

module.exports = mongoose.model('User', userSchema);