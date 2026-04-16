const Web3 = require('web3');

const GANACHE_URL = process.env.BLOCKCHAIN_URL || 'http://127.0.0.1:8545';

// Create provider
const web3Provider = new Web3.providers.HttpProvider(GANACHE_URL, {
    keepAlive: true,
    timeout: 20000
});

const web3 = new Web3(web3Provider);

// ==============================
// LOAD CONTRACT
// ==============================
let contract;

try {
    const contractJSON = require('../contracts/DLPSystem.json'); // ⚠️ path updated
    const contractABI = contractJSON.abi;
    const contractAddress = process.env.CONTRACT_ADDRESS;

    if (!contractAddress) {
        console.error('⚠️ CONTRACT_ADDRESS not set in .env file');
    } else {
        contract = new web3.eth.Contract(contractABI, contractAddress);
        console.log('✅ Smart contract loaded at:', contractAddress);
    }
} catch (error) {
    console.error('❌ Error loading contract:', error.message);
}

// ==============================
// TEST CONNECTION
// ==============================
const testBlockchainConnection = async () => {
    try {
        const isListening = await web3.eth.net.isListening();
        console.log('✅ Blockchain:', isListening ? 'Connected' : 'Not Connected');

        const accounts = await web3.eth.getAccounts();
        console.log('✅ Accounts:', accounts.length);

        if (contract) {
            const admin = await contract.methods.admin().call();
            console.log('✅ Contract admin:', admin);
        }
    } catch (error) {
        console.error('❌ Blockchain connection failed:', error.message);
        console.log('Make sure Ganache is running on', GANACHE_URL);
    }
};

// ==============================
// EXPORTS
// ==============================
module.exports = {
    web3,
    contract,
    testBlockchainConnection
};