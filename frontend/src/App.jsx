/* eslint-disable react-hooks/rules-of-hooks */
import React, { useState, useEffect } from 'react';
import { Shield, Users, File, Activity, Bell, Download, Upload, CheckCircle, XCircle, Eye, LogOut, Wallet } from 'lucide-react';

// API Configuration - UPDATE THIS TO YOUR PORT
const API_BASE = 'http://localhost:5000/api';
const GANACHE_RPC = 'http://127.0.0.1:8545'; // Your Ganache CLI port
const CONTRACT_ADDRESS = '0xe78A0F7E598Cc8b0Bb87894B0F60dD2a88d6a8Ab'; // From .env

// Contract ABI (minimal for registerUser)
const CONTRACT_ABI = [
  {
    "inputs": [
      {"internalType": "string", "name": "_email", "type": "string"},
      {"internalType": "string", "name": "_role", "type": "string"}
    ],
    "name": "registerUser",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [{"internalType": "address", "name": "_userAddress", "type": "address"}],
    "name": "isUserAuthorized",
    "outputs": [{"internalType": "bool", "name": "", "type": "bool"}],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "admin",
    "outputs": [{"internalType": "address", "name": "", "type": "address"}],
    "stateMutability": "view",
    "type": "function"
  }
];

const DLPSystem = () => {
  const [currentView, setCurrentView] = useState('login');
  const [user, setUser] = useState(null);
  const [walletConnected, setWalletConnected] = useState(false);
  const [walletAddress, setWalletAddress] = useState('');
  const [web3, setWeb3] = useState(null);
  const [contract, setContract] = useState(null);
  const [loading, setLoading] = useState(false);
  
  // Admin State
  const [pendingUsers, setPendingUsers] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [activityLogs, setActivityLogs] = useState([]);
  
  // File State
  const [files, setFiles] = useState([]);
  const [uploadFile, setUploadFile] = useState(null);
  
  // Notifications
  const [notifications, setNotifications] = useState([]);

  const [regEmail, setRegEmail] = useState('');
  const [regRole, setRegRole] = useState('employee');

  // Check if MetaMask is installed
  useEffect(() => {
    if (typeof window.ethereum === 'undefined') {
      addNotification('Please install MetaMask browser extension', 'error');
    } else {
      // Listen for account changes
      window.ethereum.on('accountsChanged', handleAccountsChanged);
      window.ethereum.on('chainChanged', () => window.location.reload());
      
      // Check if already connected
      checkIfWalletIsConnected();
    }
    
    return () => {
      if (window.ethereum) {
        window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
      }
    };
  }, []);

  // Check if wallet is already connected
  const checkIfWalletIsConnected = async () => {
    try {
      const accounts = await window.ethereum.request({ method: 'eth_accounts' });
      if (accounts.length > 0) {
        setWalletAddress(accounts[0]);
        setWalletConnected(true);
        await initWeb3(accounts[0]);
      }
    } catch (error) {
      console.error('Error checking wallet connection:', error);
    }
  };

  // Handle account changes
  const handleAccountsChanged = (accounts) => {
    if (accounts.length === 0) {
      // User disconnected wallet
      setWalletConnected(false);
      setWalletAddress('');
      setUser(null);
      setCurrentView('login');
      addNotification('Wallet disconnected', 'info');
    } else if (accounts[0] !== walletAddress) {
      // User switched accounts
      setWalletAddress(accounts[0]);
      setUser(null);
      setCurrentView('login');
      addNotification('Account switched. Please login again.', 'info');
    }
  };

  // Initialize Web3 and Contract
  const initWeb3 = async (address) => {
    try {
      // Dynamic import of Web3
      const Web3 = (await import('web3')).default;
      const web3Instance = new Web3(window.ethereum);
      setWeb3(web3Instance);
      
      // Get network ID and check if correct
      const networkId = await web3Instance.eth.net.getId();
      console.log('Connected to network:', networkId);
      
      // Initialize contract
      const contractInstance = new web3Instance.eth.Contract(CONTRACT_ABI, CONTRACT_ADDRESS);
      setContract(contractInstance);
      console.log('Contract initialized at:', CONTRACT_ADDRESS);
      
      return true;
    } catch (error) {
      console.error('Web3 initialization error:', error);
      addNotification('Failed to initialize Web3', 'error');
      return false;
    }
  };

  // Connect MetaMask Wallet
  const connectWallet = async () => {
    if (typeof window.ethereum === 'undefined') {
      addNotification('MetaMask is not installed. Please install MetaMask extension.', 'error');
      window.open('https://metamask.io/download/', '_blank');
      return;
    }

    setLoading(true);
    try {
      // Request account access
      const accounts = await window.ethereum.request({ 
        method: 'eth_requestAccounts' 
      });
      
      if (accounts.length === 0) {
        addNotification('No accounts found. Please create an account in MetaMask.', 'error');
        return;
      }

      const address = accounts[0];
      setWalletAddress(address);
      setWalletConnected(true);
      
      // Initialize Web3
      await initWeb3(address);
      
      // Check if connected to correct network
      const chainId = await window.ethereum.request({ method: 'eth_chainId' });
      console.log('Chain ID:', chainId);
      
      // Ganache CLI default is 1337 (0x539)
      if (chainId !== '0x539' && chainId !== '0x1691') {
        addNotification('Please connect to Ganache network (Chain ID 1337)', 'error');
        await switchToGanacheNetwork();
      } else {
        addNotification('Wallet connected successfully!', 'success');
      }
      
    } catch (error) {
      console.error('Wallet connection error:', error);
      if (error.code === 4001) {
        addNotification('Connection request rejected', 'error');
      } else {
        addNotification('Failed to connect wallet: ' + error.message, 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  // Switch to Ganache Network
  const switchToGanacheNetwork = async () => {
    try {
      await window.ethereum.request({
        method: 'wallet_addEthereumChain',
        params: [{
          chainId: '0x539', // 1337 in hex
          chainName: 'Ganache Local',
          nativeCurrency: {
            name: 'Ethereum',
            symbol: 'ETH',
            decimals: 18
          },
          rpcUrls: [GANACHE_RPC],
          blockExplorerUrls: null
        }]
      });
      addNotification('Switched to Ganache network', 'success');
    } catch (error) {
      console.error('Network switch error:', error);
      addNotification('Failed to switch network. Please add Ganache network manually.', 'error');
    }
  };

  // Disconnect Wallet
  const disconnectWallet = () => {
    setWalletConnected(false);
    setWalletAddress('');
    setUser(null);
    setCurrentView('login');
    addNotification('Wallet disconnected', 'info');
  };

  // Add Notification
  const addNotification = (message, type = 'info') => {
    const id = Date.now();
    setNotifications(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setNotifications(prev => prev.filter(n => n.id !== id));
    }, 5000);
  };

  // Register User
  const handleRegister = async (email, role) => {
    if (!walletConnected) {
      addNotification('Please connect your wallet first', 'error');
      return;
    }

    if (!contract) {
      addNotification('Contract not initialized. Please reconnect wallet.', 'error');
      return;
    }

    setLoading(true);
    let txHash = null;
    
    try {
      // Step 1: Register on blockchain via MetaMask
      addNotification('Please confirm the transaction in MetaMask...', 'info');
      
      const tx = await contract.methods.registerUser(email, role).send({
        from: walletAddress,
        gas: 500000
      });
      
      txHash = tx.transactionHash;
      console.log('Blockchain registration successful:', txHash);
      addNotification('Blockchain registration confirmed!', 'success');
    } catch (blockchainError) {
      console.error('Blockchain registration error:', blockchainError);
      if (blockchainError.code === 4001) {
        addNotification('Transaction rejected by user', 'error');
        setLoading(false);
        return;
      }
      // Continue with backend registration even if blockchain fails
      addNotification('Blockchain registration failed, continuing with backend registration...', 'warning');
    }

    // Step 2: Register on backend
    try {
      const response = await fetch(`${API_BASE}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          walletAddress,
          email,
          role,
          txHash
        })
      });

      const data = await response.json();

      if (response.ok) {
        addNotification('Registration submitted! Awaiting admin approval.', 'success');
        setCurrentView('login');
      } else {
        addNotification(data.error || 'Registration failed', 'error');
      }
    } catch (error) {
      console.error('Backend registration error:', error);
      addNotification('Backend registration failed: ' + error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  // Login User
  const handleLogin = async () => {
    if (!walletConnected) {
      addNotification('Please connect your wallet first', 'error');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ walletAddress })
      });

      const data = await response.json();

      if (response.ok) {
        setUser(data.user);
        localStorage.setItem('dlp_token', data.token);
        localStorage.setItem('dlp_user', JSON.stringify(data.user));
        
        setCurrentView(data.user.role === 'admin' ? 'admin-dashboard' : 'employee-dashboard');
        addNotification('Login successful!', 'success');
        
        // Load initial data
        if (data.user.role === 'admin') {
          await loadAdminData(data.token);
        }
        await loadFiles(data.token);
      } else {
        addNotification(data.error || 'Login failed', 'error');
      }
    } catch (error) {
      console.error('Login error:', error);
      addNotification('Login failed: ' + error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  // Load Admin Data
  const loadAdminData = async (token) => {
    try {
      const [pendingRes, usersRes] = await Promise.all([
        fetch(`${API_BASE}/admin/pending-approvals`, {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        fetch(`${API_BASE}/admin/users`, {
          headers: { 'Authorization': `Bearer ${token}` }
        })
      ]);

      if (pendingRes.ok) {
        const pendingData = await pendingRes.json();
        setPendingUsers(pendingData.pendingUsers || []);
      }

      if (usersRes.ok) {
        const usersData = await usersRes.json();
        setAllUsers(usersData.users || []);
      }
    } catch (error) {
      console.error('Error loading admin data:', error);
    }
  };

  // Load Files
  const loadFiles = async (token) => {
    try {
      const response = await fetch(`${API_BASE}/files`, {
        headers: { 'Authorization': `Bearer ${token || localStorage.getItem('dlp_token')}` }
      });

      if (response.ok) {
        const data = await response.json();
        setFiles(data.files || []);
      }
    } catch (error) {
      console.error('Error loading files:', error);
    }
  };

  // Approve User
  const approveUser = async (userAddress) => {
    setLoading(true);
    try {
      const token = localStorage.getItem('dlp_token');
      const response = await fetch(`${API_BASE}/admin/approve-user`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ userAddress })
      });

      if (response.ok) {
        setPendingUsers(prev => prev.filter(u => u.address !== userAddress));
        addNotification('User approved successfully', 'success');
        await loadAdminData(token);
      } else {
        const data = await response.json();
        addNotification(data.error || 'Failed to approve user', 'error');
      }
    } catch (error) {
      addNotification('Approval failed: ' + error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  // Upload File
  const handleFileUpload = async () => {
    if (!uploadFile) {
      addNotification('Please select a file first', 'error');
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('file', uploadFile);

      const token = localStorage.getItem('dlp_token');
      const response = await fetch(`${API_BASE}/files/upload`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      if (response.ok) {
        const data = await response.json();
        addNotification('File uploaded successfully!', 'success');
        setUploadFile(null);
        await loadFiles(token);
      } else {
        const data = await response.json();
        addNotification(data.error || 'Upload failed', 'error');
      }
    } catch (error) {
      addNotification('Upload failed: ' + error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  // Download File
  const handleFileDownload = async (fileId, fileName) => {
    setLoading(true);
    try {
      const token = localStorage.getItem('dlp_token');
      const response = await fetch(`${API_BASE}/files/download/${fileId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        
        addNotification(`${fileName} downloaded. Admin has been notified.`, 'success');
      } else {
        addNotification('Download failed', 'error');
      }
    } catch (error) {
      addNotification('Download failed: ' + error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  // Logout
  const handleLogout = () => {
    localStorage.removeItem('dlp_token');
    localStorage.removeItem('dlp_user');
    setUser(null);
    setCurrentView('login');
    addNotification('Logged out successfully', 'success');
  };

  // Loading Spinner
  const LoadingSpinner = () => (
    <div className="flex items-center justify-center space-x-2">
      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
      <span>Processing...</span>
    </div>
  );

  // Notifications Component
  const Notifications = () => (
    <div className="fixed top-4 right-4 z-50 space-y-2 max-w-md">
      {notifications.map(notif => (
        <div 
          key={notif.id}
          className={`px-4 py-3 rounded-lg shadow-lg flex items-center space-x-2 animate-slideIn ${
            notif.type === 'success' ? 'bg-green-500 text-white' :
            notif.type === 'error' ? 'bg-red-500 text-white' :
            'bg-blue-500 text-white'
          }`}
        >
          <Bell className="w-4 h-4 flex-shrink-0" />
          <span className="text-sm">{notif.message}</span>
        </div>
      ))}
    </div>
  );

  // Login View
  if (currentView === 'login') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <Notifications />
        <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-indigo-600 rounded-full mb-4">
              <Shield className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-gray-800">DLP System</h1>
            <p className="text-gray-600 mt-2">Blockchain-Based Data Protection</p>
          </div>

          {!walletConnected ? (
            <div className="space-y-4">
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <p className="text-sm text-yellow-800 flex items-center">
                  <Wallet className="w-4 h-4 mr-2" />
                  Connect your MetaMask wallet to continue
                </p>
              </div>
              
              <button
                onClick={connectWallet}
                disabled={loading}
                className="w-full bg-indigo-600 text-white py-3 rounded-lg font-semibold hover:bg-indigo-700 transition disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
              >
                {loading ? <LoadingSpinner /> : (
                  <>
                    <Wallet className="w-5 h-5" />
                    <span>Connect MetaMask Wallet</span>
                  </>
                )}
              </button>

              <div className="text-center text-sm text-gray-600">
                <p>Don't have MetaMask?</p>
                <a 
                  href="https://metamask.io/download/" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-indigo-600 hover:underline"
                >
                  Install MetaMask Extension
                </a>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                <p className="text-xs text-green-600 mb-1">Connected Wallet</p>
                <p className="text-sm text-green-800 font-mono break-all">
                  {walletAddress}
                </p>
              </div>
              
              <button
                onClick={handleLogin}
                disabled={loading}
                className="w-full bg-indigo-600 text-white py-3 rounded-lg font-semibold hover:bg-indigo-700 transition disabled:bg-gray-400 disabled:cursor-not-allowed"
              >
                {loading ? <LoadingSpinner /> : 'Login with Blockchain Auth'}
              </button>

              <button
                onClick={() => setCurrentView('register')}
                disabled={loading}
                className="w-full border-2 border-indigo-600 text-indigo-600 py-3 rounded-lg font-semibold hover:bg-indigo-50 transition disabled:bg-gray-100 disabled:cursor-not-allowed"
              >
                Register New Account
              </button>

              <button
                onClick={disconnectWallet}
                className="w-full border-2 border-gray-300 text-gray-700 py-2 rounded-lg text-sm hover:bg-gray-50 transition"
              >
                Disconnect Wallet
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Register View
  if (currentView === 'register') {


    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <Notifications />
        <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md">
          <h2 className="text-2xl font-bold text-gray-800 mb-6">Register Account</h2>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
              <input
                type="email"
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                placeholder="your.email@company.com"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Role</label>
              <select
                value={regRole}
                onChange={(e) => setRegRole(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              >
                <option value="employee">Employee</option>
                <option value="manager">Manager</option>
              </select>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
              <p className="text-xs text-blue-600 mb-1">Your Wallet</p>
              <p className="text-xs text-blue-800 font-mono break-all">{walletAddress}</p>
            </div>

            <button
              onClick={() => handleRegister(regEmail, regRole)}
              disabled={loading || !regEmail}
              className="w-full bg-indigo-600 text-white py-3 rounded-lg font-semibold hover:bg-indigo-700 transition disabled:bg-gray-400 disabled:cursor-not-allowed"
            >
              {loading ? <LoadingSpinner /> : 'Submit Registration'}
            </button>

            <button
              onClick={() => setCurrentView('login')}
              className="w-full border-2 border-gray-300 text-gray-700 py-3 rounded-lg font-semibold hover:bg-gray-50 transition"
            >
              Back to Login
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Admin Dashboard (rest of the code remains the same as before)
  if (currentView === 'admin-dashboard') {
    return (
      <div className="min-h-screen bg-gray-50">
        <Notifications />
        
        <div className="bg-white shadow-sm border-b">
          <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Shield className="w-8 h-8 text-indigo-600" />
              <div>
                <h1 className="text-xl font-bold text-gray-800">Admin Dashboard</h1>
                <p className="text-sm text-gray-600">{user?.email}</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="text-right">
                <p className="text-xs text-gray-500">Wallet</p>
                <p className="text-xs font-mono text-gray-700">{walletAddress.slice(0,6)}...{walletAddress.slice(-4)}</p>
              </div>
              <button onClick={handleLogout} className="flex items-center space-x-2 text-gray-600 hover:text-gray-800">
                <LogOut className="w-5 h-5" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 py-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <div className="bg-white rounded-xl shadow-sm p-6 border-l-4 border-blue-500">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total Users</p>
                  <p className="text-3xl font-bold text-gray-800">{allUsers.length}</p>
                </div>
                <Users className="w-12 h-12 text-blue-500 opacity-20" />
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm p-6 border-l-4 border-yellow-500">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Pending Approvals</p>
                  <p className="text-3xl font-bold text-gray-800">{pendingUsers.length}</p>
                </div>
                <Bell className="w-12 h-12 text-yellow-500 opacity-20" />
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm p-6 border-l-4 border-green-500">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total Files</p>
                  <p className="text-3xl font-bold text-gray-800">{files.length}</p>
                </div>
                <File className="w-12 h-12 text-green-500 opacity-20" />
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm p-6 border-l-4 border-purple-500">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Activity Logs</p>
                  <p className="text-3xl font-bold text-gray-800">{activityLogs.length}</p>
                </div>
                <Activity className="w-12 h-12 text-purple-500 opacity-20" />
              </div>
            </div>
          </div>

          {pendingUsers.length > 0 && (
            <div className="bg-white rounded-xl shadow-sm p-6 mb-8">
              <h2 className="text-lg font-bold text-gray-800 mb-4 flex items-center">
                <Bell className="w-5 h-5 mr-2 text-yellow-500" />
                Pending User Approvals
              </h2>
              <div className="space-y-3">
                {pendingUsers.map(pendingUser => (
                  <div key={pendingUser.address} className="flex items-center justify-between p-4 bg-yellow-50 rounded-lg border border-yellow-200">
                    <div>
                      <p className="font-semibold text-gray-800">{pendingUser.email}</p>
                      <p className="text-sm text-gray-600">Role: {pendingUser.role}</p>
                      <p className="text-xs text-gray-500 font-mono">{pendingUser.address}</p>
                    </div>
                    <button
                      onClick={() => approveUser(pendingUser.address)}
                      disabled={loading}
                      className="bg-green-500 text-white px-4 py-2 rounded-lg hover:bg-green-600 transition flex items-center space-x-2 disabled:bg-gray-400"
                    >
                      <CheckCircle className="w-4 h-4" />
                      <span>{loading ? 'Approving...' : 'Approve'}</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="bg-white rounded-xl shadow-sm p-6">
            <h2 className="text-lg font-bold text-gray-800 mb-4">All Files</h2>
            <div className="space-y-3">
              {files.map(file => (
                <div key={file.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div>
                    <p className="font-semibold text-gray-800">{file.fileName}</p>
                    <p className="text-sm text-gray-600">Uploaded by {file.uploadedBy} • {new Date(file.uploadedAt).toLocaleDateString()}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Employee Dashboard
  if (currentView === 'employee-dashboard') {
    return (
      <div className="min-h-screen bg-gray-50">
        <Notifications />
        
        <div className="bg-white shadow-sm border-b">
          <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Shield className="w-8 h-8 text-indigo-600" />
              <div>
                <h1 className="text-xl font-bold text-gray-800">Employee Portal</h1>
                <p className="text-sm text-gray-600">{user?.email}</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="text-right">
                <p className="text-xs text-gray-500">Wallet</p>
                <p className="text-xs font-mono text-gray-700">{walletAddress.slice(0,6)}...{walletAddress.slice(-4)}</p>
              </div>
              <button onClick={handleLogout} className="flex items-center space-x-2 text-gray-600 hover:text-gray-800">
                <LogOut className="w-5 h-5" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 py-8">
          <div className="bg-white rounded-xl shadow-sm p-6 mb-8">
            <h2 className="text-lg font-bold text-gray-800 mb-4 flex items-center">
              <Upload className="w-5 h-5 mr-2 text-indigo-500" />
              Upload File
            </h2>
            <div className="flex items-center space-x-4">
              <input
                type="file"
                onChange={(e) => setUploadFile(e.target.files[0])}
                className="flex-1 text-sm text-gray-600 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
              />
              <button
                onClick={handleFileUpload}
                disabled={!uploadFile || loading}
                className="bg-indigo-600 text-white px-6 py-2 rounded-lg hover:bg-indigo-700 transition disabled:bg-gray-300 disabled:cursor-not-allowed"
              >
                {loading ? 'Uploading...' : 'Upload'}
              </button>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-6">
            <h2 className="text-lg font-bold text-gray-800 mb-4 flex items-center">
              <File className="w-5 h-5 mr-2 text-green-500" />
              Available Files
            </h2>
            <div className="space-y-3">
              {files.map(file => (
                <div key={file.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition">
                  <div>
                    <p className="font-semibold text-gray-800">{file.fileName}</p>
                    <p className="text-sm text-gray-600">Uploaded by {file.uploadedBy} • {new Date(file.uploadedAt).toLocaleDateString()}</p>
                  </div>
                  <button
                    onClick={() => handleFileDownload(file.id, file.fileName)}
                    disabled={loading}
                    className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition flex items-center space-x-2 disabled:bg-gray-400"
                  >
                    <Download className="w-4 h-4" />
                    <span>{loading ? 'Downloading...' : 'Download'}</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return null;
};

export default DLPSystem;