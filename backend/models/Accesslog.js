// Access Log Schema
const mongoose = require('mongoose');
const accessLogSchema = new mongoose.Schema({
    userAddress: {
        type: String,
        required: true
    },
    fileName: {
        type: String,
        required: true
    },
    fileId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'File'
    },
    action: {
        type: String,
        required: true,
        enum: ['upload', 'download', 'view', 'delete', 'share', 'modify']
    },
    timestamp: {
        type: Date,
        default: Date.now
    },
    ipAddress: String,
    userAgent: String,
    blockchainTxHash: String,
    success: {
        type: Boolean,
        default: true
    },
    errorMessage: String
}, { timestamps: true });

// Indexes
accessLogSchema.index({ userAddress: 1, timestamp: -1 });
accessLogSchema.index({ fileId: 1 });
accessLogSchema.index({ action: 1 });

module.exports = mongoose.model('AccessLog', accessLogSchema);
