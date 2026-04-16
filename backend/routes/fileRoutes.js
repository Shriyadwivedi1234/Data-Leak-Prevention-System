const express = require('express');
const router = express.Router();

const authenticateToken = require('../middleware/auth');
const upload = require('../middleware/upload');

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// Models
const File = require('../models/File');
const AccessLog = require('../models/Accesslog');
const User = require('../models/User');
const Notification = require('../models/Notification');

// Blockchain + email (adjust if different paths)
const { contract, web3 } = require('../services/blockchainService');
const { transporter, sendDownloadNotification } = require('../services/emailService');


// ✅ Upload File
router.post('/upload', authenticateToken, upload.single('file'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No file uploaded' });
        }

        const fileHash = crypto
            .createHash('sha256')
            .update(fs.readFileSync(req.file.path))
            .digest('hex');

        const file = new File({
            fileName: req.file.originalname,
            fileHash,
            filePath: req.file.path,
            fileSize: req.file.size,
            fileType: path.extname(req.file.originalname),
            mimeType: req.file.mimetype,
            uploadedBy: req.user.walletAddress
        });

        await file.save();

        await AccessLog.create({
            userAddress: req.user.walletAddress,
            fileName: req.file.originalname,
            fileId: file._id,
            action: 'upload',
            ipAddress: req.ip,
            userAgent: req.headers['user-agent']
        });

        if (contract) {
            try {
                await contract.methods.logFileAccess(
                    req.file.originalname,
                    fileHash,
                    'upload',
                    req.ip
                ).send({
                    from: req.user.walletAddress,
                    gas: 500000,
                    gasPrice: await web3.eth.getGasPrice()
                });
            } catch (error) {
                console.error('Blockchain logging failed:', error.message);
            }
        }

        res.json({
            success: true,
            message: 'File uploaded successfully',
            fileId: file._id,
            fileHash
        });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});


// ✅ Get All Files
router.get('/', authenticateToken, async (req, res) => {
    try {
        const files = await File.find({ isDeleted: false })
            .sort({ uploadedAt: -1 })
            .select('-filePath');

        res.json({ success: true, files });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});


// ✅ Download File
router.get('/download/:fileId', authenticateToken, async (req, res) => {
    try {
        const file = await File.findById(req.params.fileId);

        if (!file || file.isDeleted) {
            return res.status(404).json({ error: 'File not found' });
        }

        file.downloadCount += 1;
        await file.save();

        await AccessLog.create({
            userAddress: req.user.walletAddress,
            fileName: file.fileName,
            fileId: file._id,
            action: 'download',
            ipAddress: req.ip,
            userAgent: req.headers['user-agent']
        });

        res.download(file.filePath, file.fileName);

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;