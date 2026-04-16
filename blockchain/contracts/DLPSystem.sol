// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract DLPSystem {
    address public admin;
    
    struct User {
        address walletAddress;
        string email;
        string role;
        bool isApproved;
        bool isActive;
        uint256 registeredAt;
    }
    
    struct FileAccess {
        address user;
        string fileName;
        string fileHash;
        string action;
        uint256 timestamp;
        string ipAddress;
    }
    
    mapping(address => User) public users;
    mapping(address => bool) public pendingApprovals;
    mapping(uint256 => FileAccess) public fileAccessLog;
    
    address[] public userList;
    uint256 public fileAccessCount;
    
    event UserRegistered(address indexed userAddress, string email);
    event UserApproved(address indexed userAddress, address indexed approvedBy);
    event UserRevoked(address indexed userAddress);
    event FileAccessed(address indexed user, string fileName, string action, uint256 timestamp);
    event RoleUpdated(address indexed userAddress, string newRole);
    
    modifier onlyAdmin() {
        require(msg.sender == admin, "Only admin can perform this action");
        _;
    }
    
    modifier onlyApprovedUser() {
        require(users[msg.sender].isApproved, "User not approved");
        require(users[msg.sender].isActive, "User account inactive");
        _;
    }
    
    constructor() {
        admin = msg.sender;
        // Register admin by default
        users[admin] = User({
            walletAddress: admin,
            email: "admin@company.com",
            role: "admin",
            isApproved: true,
            isActive: true,
            registeredAt: block.timestamp
        });
        userList.push(admin);
    }
    
    // User registration (requires admin approval)
    function registerUser(string memory _email, string memory _role) public {
        require(users[msg.sender].walletAddress == address(0), "User already registered");
        require(bytes(_email).length > 0, "Email required");
        
        users[msg.sender] = User({
            walletAddress: msg.sender,
            email: _email,
            role: _role,
            isApproved: false,
            isActive: true,
            registeredAt: block.timestamp
        });
        
        pendingApprovals[msg.sender] = true;
        userList.push(msg.sender);
        
        emit UserRegistered(msg.sender, _email);
    }
    
    // Admin approves user login
    function approveUser(address _userAddress) public onlyAdmin {
        require(users[_userAddress].walletAddress != address(0), "User not found");
        require(!users[_userAddress].isApproved, "User already approved");
        
        users[_userAddress].isApproved = true;
        pendingApprovals[_userAddress] = false;
        
        emit UserApproved(_userAddress, msg.sender);
    }
    
    // Revoke user access
    function revokeUser(address _userAddress) public onlyAdmin {
        require(users[_userAddress].walletAddress != address(0), "User not found");
        
        users[_userAddress].isApproved = false;
        users[_userAddress].isActive = false;
        
        emit UserRevoked(_userAddress);
    }
    
    // Update user role (RBAC)
    function updateUserRole(address _userAddress, string memory _newRole) public onlyAdmin {
        require(users[_userAddress].walletAddress != address(0), "User not found");
        
        users[_userAddress].role = _newRole;
        
        emit RoleUpdated(_userAddress, _newRole);
    }
    
    // Log file access (download/view)
    function logFileAccess(
        string memory _fileName,
        string memory _fileHash,
        string memory _action,
        string memory _ipAddress
    ) public onlyApprovedUser {
        fileAccessLog[fileAccessCount] = FileAccess({
            user: msg.sender,
            fileName: _fileName,
            fileHash: _fileHash,
            action: _action,
            timestamp: block.timestamp,
            ipAddress: _ipAddress
        });
        
        emit FileAccessed(msg.sender, _fileName, _action, block.timestamp);
        fileAccessCount++;
    }
    
    // Check if user is authorized
    function isUserAuthorized(address _userAddress) public view returns (bool) {
        return users[_userAddress].isApproved && users[_userAddress].isActive;
    }
    
    // Get user details - FIXED VERSION
    function getUserDetails(address _userAddress) public view returns (
        string memory email,
        string memory role,
        bool isApproved,
        bool isActive,
        uint256 registeredAt
    ) {
        User memory user = users[_userAddress];
        return (user.email, user.role, user.isApproved, user.isActive, user.registeredAt);
    }
    
    // Get pending count (more gas efficient)
    function getPendingCount() public view returns (uint256) {
        uint256 count = 0;
        for (uint256 i = 0; i < userList.length; i++) {
            if (pendingApprovals[userList[i]]) {
                count++;
            }
        }
        return count;
    }
    
    // Get pending approval at index
    function getPendingUserAt(uint256 index) public view onlyAdmin returns (address) {
        uint256 currentIndex = 0;
        for (uint256 i = 0; i < userList.length; i++) {
            if (pendingApprovals[userList[i]]) {
                if (currentIndex == index) {
                    return userList[i];
                }
                currentIndex++;
            }
        }
        revert("Index out of bounds");
    }
    
    // Get file access count for user
    function getUserAccessCount(address _userAddress) public view returns (uint256) {
        uint256 count = 0;
        for (uint256 i = 0; i < fileAccessCount; i++) {
            if (fileAccessLog[i].user == _userAddress) {
                count++;
            }
        }
        return count;
    }
    
    // Get file access at index for user
    function getUserFileAccessAt(address _userAddress, uint256 index) public view returns (
        string memory fileName,
        string memory action,
        uint256 timestamp
    ) {
        uint256 currentIndex = 0;
        for (uint256 i = fileAccessCount; i > 0; i--) {
            if (fileAccessLog[i-1].user == _userAddress) {
                if (currentIndex == index) {
                    FileAccess memory fa = fileAccessLog[i-1];
                    return (fa.fileName, fa.action, fa.timestamp);
                }
                currentIndex++;
            }
        }
        revert("Index out of bounds");
    }
    
    // Get all users count
    function getTotalUsers() public view returns (uint256) {
        return userList.length;
    }
    
    // Get user at index
    function getUserAt(uint256 index) public view returns (address) {
        require(index < userList.length, "Index out of bounds");
        return userList[index];
    }
    
    // Check if user exists
    function userExists(address _userAddress) public view returns (bool) {
        return users[_userAddress].walletAddress != address(0);
    }
}