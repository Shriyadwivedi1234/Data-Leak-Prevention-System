// File schema
const mongoose = require('mongoose');
const fileSchema = new mongoose.Schema({
    fileName: {
        type: String,
        required: true
    },
    fileHash: {
        type: String,
        required: true,
        unique: true
    },
    filePath: {
        type: String,
        required: true
    },
    fileSize: {
        type: Number,
        required: true
    },
    fileType: String,
    mimeType: String,
    uploadedBy: {
        type: String,
        required: true,
        ref: 'User'
    },
    uploadedAt: {
        type: Date,
        default: Date.now
    },
    watermarkId: String,
    isEncrypted: {
        type: Boolean,
        default: false
    },
    encryptionKeyHash: String,
    description: String,
    tags: [String],
    category: String,
    accessLevel: {
        type: String,
        enum: ['public', 'internal', 'confidential', 'restricted'],
        default: 'internal'
    },
    downloadCount: {
        type: Number,
        default: 0
    },
    viewCount: {
        type: Number,
        default: 0
    },
    isDeleted: {
        type: Boolean,
        default: false
    },
    deletedAt: Date,
    deletedBy: String
}, { timestamps: true });

// Indexes
fileSchema.index({ fileHash: 1 });
fileSchema.index({ uploadedBy: 1 });
fileSchema.index({ uploadedAt: -1 });
fileSchema.index({ fileName: 'text', description: 'text' });
fileSchema.index({ tags: 1 });

module.exports = mongoose.model('File', fileSchema);
