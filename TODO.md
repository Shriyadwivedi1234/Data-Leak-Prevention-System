# Diagnosing Login Issues in DLP System

## Information Gathered
- **Frontend (App.jsx)**: Login requires MetaMask wallet connection, sends walletAddress to `/api/auth/login`
- **Backend (server.js)**: Login endpoint checks `isUserAuthorized` on blockchain, generates JWT if approved
- **Smart Contract (DLPSystem.sol)**: `isUserAuthorized` returns true if user is approved and active
- **Admin Registration**: Admin is pre-registered in contract constructor with email "admin@company.com"

## Potential Login Issues
1. **Blockchain Connection**: Backend may not connect to Ganache/Truffle
2. **User Approval**: Users not approved by admin after registration
3. **Contract Deployment**: Contract not deployed or wrong address in .env
4. **MetaMask Issues**: Wrong network, wallet not connected, or account issues
5. **Environment Variables**: Missing CONTRACT_ADDRESS, BLOCKCHAIN_URL, etc.
6. **Database Issues**: SQLite database not initialized properly

## Plan
- [ ] Check backend server logs for errors during login attempts
- [ ] Verify blockchain connection (Ganache running, contract deployed)
- [ ] Check environment variables (.env file)
- [ ] Test contract methods directly
- [ ] Verify user registration and approval flow
- [ ] Check MetaMask connection and network
- [ ] Run frontend and attempt login to capture errors

## Followup Steps
- [ ] Start backend server and check for startup errors
- [ ] Check blockchain network status
- [ ] Test login with different scenarios (approved user, unapproved user, admin)
- [ ] Fix identified issues
- [ ] Test complete login flow
