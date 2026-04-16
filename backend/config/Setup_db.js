// setup-complete-db.js
db = db.getSiblingDB('dlp_system');

print("🚀 Starting DLP System Database Setup\n");

// Drop existing collections (clean start)
db.users.drop();
db.files.drop();
db.access_logs.drop();

// 1. USERS COLLECTION
print("1️⃣  Creating users collection...");
db.createCollection("users", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["walletAddress", "email", "role"],
      properties: {
        walletAddress: {
          bsonType: "string",
          pattern: "^0x[a-fA-F0-9]{40}$",
          description: "Ethereum wallet address - required"
        },
        email: {
          bsonType: "string",
          pattern: "^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$",
          description: "Email address - required"
        },
        role: {
          enum: ["admin", "manager", "employee"],
          description: "User role - required"
        },
        isApproved: {
          bsonType: "bool",
          description: "Approval status"
        },
        isActive: {
          bsonType: "bool",
          description: "Active status"
        },
        registeredAt: {
          bsonType: "date",
          description: "Registration timestamp"
        },
        approvedAt: {
          bsonType: "date",
          description: "Approval timestamp"
        },
        approvedBy: {
          bsonType: "string",
          description: "Wallet address of approver"
        },
        lastLogin: {
          bsonType: "date",
          description: "Last login timestamp"
        },
        profile: {
          bsonType: "object",
          properties: {
            firstName: { bsonType: "string" },
            lastName: { bsonType: "string" },
            department: { bsonType: "string" },
            phoneNumber: { bsonType: "string" }
          }
        }
      }
    }
  }
});

// Create indexes for users collection
db.users.createIndex({ "walletAddress": 1 }, { unique: true });
db.users.createIndex({ "email": 1 }, { unique: true });
db.users.createIndex({ "role": 1 });
db.users.createIndex({ "isApproved": 1, "isActive": 1 });
db.users.createIndex({ "registeredAt": -1 });
print("   ✅ Users collection created with 5 indexes\n");

// 2. FILES COLLECTION
print("2️⃣  Creating files collection...");

db.createCollection("files", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["fileName", "fileHash", "filePath", "uploadedBy"],
      properties: {
        fileName: {
          bsonType: "string",
          description: "Original file name - required"
        },
        fileHash: {
          bsonType: "string",
          description: "SHA-256 hash of file - required"
        },
        filePath: {
          bsonType: "string",
          description: "Storage path - required"
        },
        fileSize: {
          bsonType: "long",
          description: "File size in bytes"
        },
        fileType: {
          bsonType: "string",
          description: "File extension"
        },
        mimeType: {
          bsonType: "string",
          description: "MIME type"
        },
        uploadedBy: {
          bsonType: "string",
          pattern: "^0x[a-fA-F0-9]{40}$",
          description: "Uploader wallet address - required"
        },
        uploadedAt: {
          bsonType: "date",
          description: "Upload timestamp"
        },
        watermarkId: {
          bsonType: "string",
          description: "Unique watermark identifier"
        },
        isEncrypted: {
          bsonType: "bool",
          description: "Encryption status"
        },
        encryptionKeyHash: {
          bsonType: "string",
          description: "Hash of encryption key"
        },
        description: {
          bsonType: "string",
          description: "File description"
        },
        tags: {
          bsonType: "array",
          items: { bsonType: "string" },
          description: "File tags"
        },
        category: {
          bsonType: "string",
          description: "File category"
        },
        accessLevel: {
          enum: ["public", "internal", "confidential", "restricted"],
          description: "Access classification"
        },
        downloadCount: {
          bsonType: "int",
          description: "Number of downloads"
        },
        viewCount: {
          bsonType: "int",
          description: "Number of views"
        },
        isDeleted: {
          bsonType: "bool",
          description: "Soft delete flag"
        },
        deletedAt: {
          bsonType: "date",
          description: "Deletion timestamp"
        },
        deletedBy: {
          bsonType: "string",
          description: "Wallet address of deleter"
        }
      }
    }
  }
});


// Create indexes for files collection
db.files.createIndex({ "fileHash": 1 }, { unique: true });
db.files.createIndex({ "uploadedBy": 1 });
db.files.createIndex({ "uploadedAt": -1 });
db.files.createIndex({ "fileName": "text", "description": "text" }); // Full-text search
db.files.createIndex({ "tags": 1 });
db.files.createIndex({ "category": 1 });
db.files.createIndex({ "accessLevel": 1 });
db.files.createIndex({ "isDeleted": 1 });
print("   ✅ Files collection created with 8 indexes\n");

// 3. ACCESS LOGS COLLECTION
print("3️⃣  Creating access_logs collection...");

db.createCollection("access_logs", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["userAddress", "fileName", "action"],
      properties: {
        userAddress: {
          bsonType: "string",
          pattern: "^0x[a-fA-F0-9]{40}$",
          description: "User wallet address - required"
        },
        fileName: {
          bsonType: "string",
          description: "File name - required"
        },
        fileId: {
          bsonType: "objectId",
          description: "Reference to files collection"
        },
        action: {
          enum: ["upload", "download", "view", "delete", "share", "modify"],
          description: "Action type - required"
        },
        timestamp: {
          bsonType: "date",
          description: "Action timestamp"
        },
        ipAddress: {
          bsonType: "string",
          description: "IP address"
        },
        userAgent: {
          bsonType: "string",
          description: "Browser/client information"
        },
        location: {
          bsonType: "object",
          properties: {
            country: { bsonType: "string" },
            city: { bsonType: "string" },
            coordinates: {
              bsonType: "object",
              properties: {
                latitude: { bsonType: "double" },
                longitude: { bsonType: "double" }
              }
            }
          }
        },
        blockchainTxHash: {
          bsonType: "string",
          description: "Blockchain transaction hash"
        },
        success: {
          bsonType: "bool",
          description: "Action success status"
        },
        errorMessage: {
          bsonType: "string",
          description: "Error message if failed"
        }
      }
    }
  }
});

// Create indexes for access_logs collection
db.access_logs.createIndex({ "userAddress": 1 });
db.access_logs.createIndex({ "fileId": 1 });
db.access_logs.createIndex({ "action": 1 });
db.access_logs.createIndex({ "timestamp": -1 });
db.access_logs.createIndex({ "blockchainTxHash": 1 });
db.access_logs.createIndex({ "userAddress": 1, "timestamp": -1 });
print("   ✅ Access logs collection created with 6 indexes\n");

// 4. Notification collection
print("4️⃣  Creating notifications collection...");


db.createCollection("notifications", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["recipientAddress", "type", "message"],
      properties: {
        recipientAddress: {
          bsonType: "string",
          pattern: "^0x[a-fA-F0-9]{40}$",
          description: "Recipient wallet address - required"
        },
        type: {
          enum: ["file_download", "file_upload", "user_approval", "security_alert", "system"],
          description: "Notification type - required"
        },
        message: {
          bsonType: "string",
          description: "Notification message - required"
        },
        title: {
          bsonType: "string",
          description: "Notification title"
        },
        data: {
          bsonType: "object",
          description: "Additional data"
        },
        isRead: {
          bsonType: "bool",
          description: "Read status"
        },
        readAt: {
          bsonType: "date",
          description: "Read timestamp"
        },
        createdAt: {
          bsonType: "date",
          description: "Creation timestamp"
        },
        priority: {
          enum: ["low", "medium", "high", "critical"],
          description: "Notification priority"
        },
        emailSent: {
          bsonType: "bool",
          description: "Email sent status"
        },
        emailSentAt: {
          bsonType: "date",
          description: "Email sent timestamp"
        }
      }
    }
  }
});

// Create indexes for notifications collection
db.notifications.createIndex({ "recipientAddress": 1, "isRead": 1 });
db.notifications.createIndex({ "createdAt": -1 });
db.notifications.createIndex({ "type": 1 });
db.notifications.createIndex({ "priority": 1 });
print("   ✅ Notifications collection created with 4 indexes\n");

// 5. BLOCKCHAIN_EVENTS COLLECTION (Cache)
print("5.  Creating BLOCKCHAIN_EVENTS COLLECTION...");
db.createCollection("blockchain_events", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["eventName", "transactionHash", "blockNumber"],
      properties: {
        eventName: {
          bsonType: "string",
          description: "Event name - required"
        },
        transactionHash: {
          bsonType: "string",
          description: "Transaction hash - required"
        },
        blockNumber: {
          bsonType: "long",
          description: "Block number - required"
        },
        blockHash: {
          bsonType: "string",
          description: "Block hash"
        },
        contractAddress: {
          bsonType: "string",
          description: "Contract address"
        },
        eventData: {
          bsonType: "object",
          description: "Event data"
        },
        timestamp: {
          bsonType: "date",
          description: "Event timestamp"
        },
        processed: {
          bsonType: "bool",
          description: "Processing status"
        },
        processedAt: {
          bsonType: "date",
          description: "Processing timestamp"
        }
      }
    }
  }
});

// Create indexes for blockchain_events collection
db.blockchain_events.createIndex({ "transactionHash": 1 }, { unique: true });
db.blockchain_events.createIndex({ "eventName": 1 });
db.blockchain_events.createIndex({ "blockNumber": 1 });
db.blockchain_events.createIndex({ "timestamp": -1 });
db.blockchain_events.createIndex({ "processed": 1 });
print("   ✅ Blockchain_Events collection created with 5 indexes\n");

// 6. SESSIONS COLLECTION
print("6.  Creating Sessions collection...");

db.createCollection("sessions", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["userAddress", "token"],
      properties: {
        userAddress: {
          bsonType: "string",
          pattern: "^0x[a-fA-F0-9]{40}$",
          description: "User wallet address - required"
        },
        token: {
          bsonType: "string",
          description: "JWT token - required"
        },
        createdAt: {
          bsonType: "date",
          description: "Session creation time"
        },
        expiresAt: {
          bsonType: "date",
          description: "Session expiration time"
        },
        ipAddress: {
          bsonType: "string",
          description: "IP address"
        },
        userAgent: {
          bsonType: "string",
          description: "User agent"
        },
        isActive: {
          bsonType: "bool",
          description: "Active status"
        },
        lastActivity: {
          bsonType: "date",
          description: "Last activity timestamp"
        }
      }
    }
  }
});

// Create indexes for sessions collection
db.sessions.createIndex({ "token": 1 }, { unique: true });
db.sessions.createIndex({ "userAddress": 1 });
db.sessions.createIndex({ "expiresAt": 1 }, { expireAfterSeconds: 0 }); // TTL index
db.sessions.createIndex({ "isActive": 1 });
print("   ✅ Sessions collection created with 4 indexes\n");

// 7. AUDIT_TRAIL COLLECTION
print("7.  Creating AUDIT_TRAIL COLLECTION...");

db.createCollection("audit_trail", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["action", "performedBy"],
      properties: {
        action: {
          bsonType: "string",
          description: "Action performed - required"
        },
        performedBy: {
          bsonType: "string",
          pattern: "^0x[a-fA-F0-9]{40}$",
          description: "User wallet address - required"
        },
        targetUser: {
          bsonType: "string",
          description: "Target user wallet address"
        },
        targetFile: {
          bsonType: "objectId",
          description: "Target file ID"
        },
        details: {
          bsonType: "object",
          description: "Action details"
        },
        timestamp: {
          bsonType: "date",
          description: "Action timestamp"
        },
        ipAddress: {
          bsonType: "string",
          description: "IP address"
        },
        severity: {
          enum: ["info", "warning", "critical"],
          description: "Severity level"
        }
      }
    }
  }
});

// Create indexes for audit_trail collection
db.audit_trail.createIndex({ "performedBy": 1 });
db.audit_trail.createIndex({ "timestamp": -1 });
db.audit_trail.createIndex({ "action": 1 });
db.audit_trail.createIndex({ "severity": 1 });
db.audit_trail.createIndex({ "targetUser": 1 });
print("   ✅ AUDIT_TRAIL COLLECTION created with 5 indexes\n");

// 8. INSERT DEFAULT ADMIN
print("8.  Creating default admin user...");
db.users.insertOne({
  walletAddress: "0x90F8bf6A479f320ead074411a4B0e7944Ea8c9C1", // First Ganache account
  email: "admin@company.com",
  role: "admin",
  isApproved: true,
  isActive: true,
  registeredAt: new Date(),
  approvedAt: new Date(),
  approvedBy: "system"
});
print("   ✅ Admin user created\n");


// =====================================================
// UTILITY FUNCTIONS
// =====================================================

// Function to create a new user
function createUser(walletAddress, email, role) {
  return db.users.insertOne({
    walletAddress: walletAddress,
    email: email,
    role: role,
    isApproved: false,
    isActive: true,
    registeredAt: new Date(),
    approvedAt: null,
    approvedBy: null,
    lastLogin: null,
    profile: {
      firstName: "",
      lastName: "",
      department: "",
      phoneNumber: ""
    }
  });
}

// Function to approve a user
function approveUser(walletAddress, approverAddress) {
  return db.users.updateOne(
    { walletAddress: walletAddress },
    { 
      $set: { 
        isApproved: true,
        approvedAt: new Date(),
        approvedBy: approverAddress
      }
    }
  );
}

// Function to log file access
function logFileAccess(userAddress, fileId, fileName, action, ipAddress, txHash) {
  return db.access_logs.insertOne({
    userAddress: userAddress,
    fileId: fileId,
    fileName: fileName,
    action: action,
    timestamp: new Date(),
    ipAddress: ipAddress,
    userAgent: "",
    blockchainTxHash: txHash,
    success: true,
    errorMessage: null
  });
}

// Function to create notification
function createNotification(recipientAddress, type, title, message, priority = "medium") {
  return db.notifications.insertOne({
    recipientAddress: recipientAddress,
    type: type,
    title: title,
    message: message,
    data: {},
    isRead: false,
    readAt: null,
    createdAt: new Date(),
    priority: priority,
    emailSent: false,
    emailSentAt: null
  });
}


// VERIFY
print("📊 Database Statistics:");
print("   Collections: " + db.getCollectionNames().length);
print("   Users: " + db.users.countDocuments());
print("   Files: " + db.files.countDocuments());
print("   Logs: " + db.access_logs.countDocuments());
print("   Notifications: " + db.notifications.countDocuments());
print("   Blockchain Events: " + db.blockchain_events.countDocuments());
print("   Sessions: " + db.sessions.countDocuments());
print("   Audit trail: " + db.audit_trail.countDocuments());

print("\n✅ Database setup complete!");
print("🎉 Ready to use!\n");