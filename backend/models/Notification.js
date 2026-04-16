// Notification Schema
const mongoose = require('mongoose');
const notificationSchema = new mongoose.Schema({
    recipientAddress: {
        type: String,
        required: true
    },
    type: {
        type: String,
        required: true,
        enum: ['file_download', 'file_upload', 'user_approval', 'security_alert', 'system']
    },
    title: String,
    message: {
        type: String,
        required: true
    },
    data: mongoose.Schema.Types.Mixed,
    isRead: {
        type: Boolean,
        default: false
    },
    readAt: Date,
    priority: {
        type: String,
        enum: ['low', 'medium', 'high', 'critical'],
        default: 'medium'
    },
    emailSent: {
        type: Boolean,
        default: false
    },
    emailSentAt: Date
}, { timestamps: true });

// Indexes
notificationSchema.index({ recipientAddress: 1, isRead: 1 });
notificationSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);