blockchain-dlp-system/
│
├── frontend/                    # React Application
│   ├── src/
│   │   ├── App.jsx             # Main React Component (provided above)
│   │   ├── index.js
│   │   └── index.css
│   ├── package.json
│   └── tailwind.config.js
│
├── backend/                     # Node.js API Server
│   ├── server.js               # Main API (provided above)
│   ├── contracts/
│   │   └── DLPSystem.json      # Compiled smart contract
│   ├── database/
│   │   └── dlp.db              # SQLite database
│   ├── uploads/                # Original files
│   ├── package.json
│   └── .env
│
├── blockchain/                  # Smart Contracts
│   ├── contracts/
│   │   └── DLPSystem.sol       # Smart contract (provided above)
│   ├── migrations/
│   │   └── 2_deploy_contracts.js
│   ├── truffle-config.js
│   └── package.json
│
├── python-services/            # Watermarking Service
│   ├── watermark_service.py    # Flask app (provided above)
│   ├── uploads/                # Linked to backend uploads
│   ├── watermarked/            # Watermarked files
│   ├── requirements.txt
│   └── .env
│
└── README.md