// server.js - Backend with MongoDB Integration
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Web3 = require('web3');
const nodemailer = require('nodemailer');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static('uploads'));

// MONGODB CONNECTION
const connectDB = require('./config/db');
connectDB();

// =====================================================
// MONGODB SCHEMAS
// =====================================================
// User Schema, File Schema, Access Log Schema, Notification Schema
const user = require('./models/User');
const File = require('./models/File');
const AccessLog = require('./models/Accesslog');
const Notification = require('./models/Notification');

// =====================================================
// WEB3 SETUP
// =====================================================
const {
  web3,
  contract,
  testBlockchainConnection
} = require('./services/blockchainService');

// Email Setup
const {
  sendAdminNotification,
  sendApprovalEmail,
  sendDownloadNotification
} = require('./services/emailService');

// Middleware functions
const upload = require('./middleware/upload');
const authenticateToken = require('./middleware/auth');

// =====================================================
// HEALTH CHECK
// =====================================================
app.get('/api/health', async (req, res) => {
    try {
        const isListening = await web3.eth.net.isListening();
        const dbStatus = mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
        
        res.json({
            status: 'healthy',
            blockchain: isListening ? 'connected' : 'disconnected',
            database: dbStatus,
            contract: contract ? 'loaded' : 'not loaded'
        });
    } catch (error) {
        res.status(500).json({
            status: 'unhealthy',
            error: error.message
        });
    }
});

// =====================================================
// AUTHENTICATION ROUTES
// =====================================================

// Register User
// ADMIN ROUTES
// FILE ROUTES
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/files', require('./routes/fileRoutes'));


// =====================================================
// START SERVER
// =====================================================
app.listen(PORT, async () => {
    console.log('\n🚀 DLP Backend Server Starting...\n');
    console.log(`📡 Server running on port ${PORT}`);
    console.log(`🔗 MongoDB: ${process.env.MONGODB_URI}`);
    console.log(`🔗 Ganache: ${process.env.GANACHE_URL}`);
    await testBlockchainConnection();
    console.log('\n✅ Server ready!\n');
});