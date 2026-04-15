// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract RealEstateRegistry {
    enum PropertyType { House, Land, Office }

    struct PropertyRecord {
        uint256 id;
        PropertyType propertyType;
        string cadastralNumber;
        string physicalAddress;
        uint256 areaSqM;
        address currentOwner;
        bool ownerVerified;
        string metadataURI;
        uint256 createdAt;
        uint256 updatedAt;
        bool exists;
    }

    struct PropertyDocument {
        string name;
        string documentURI;
        bytes32 documentHash;
        address uploadedBy;
        uint256 uploadedAt;
    }

    struct PropertyHistoryEntry {
        string action;
        address actor;
        address fromOwner;
        address toOwner;
        uint256 price;
        string note;
        uint256 timestamp;
    }

    address public immutable admin;
    uint256 public propertyCount;

    mapping(address => bool) public verifiers;
    mapping(uint256 => PropertyRecord) private properties;
    mapping(uint256 => PropertyDocument[]) private propertyDocuments;
    mapping(uint256 => PropertyHistoryEntry[]) private propertyHistory;
    mapping(uint256 => mapping(address => bool)) private propertyAccess;

    event PropertyRegistered(uint256 indexed propertyId, address indexed owner, string cadastralNumber);
    event OwnerVerified(uint256 indexed propertyId, address indexed verifier, bool approved);
    event PropertyTransferred(uint256 indexed propertyId, address indexed fromOwner, address indexed toOwner, uint256 price);
    event DocumentAdded(uint256 indexed propertyId, string name, address indexed uploadedBy);
    event AccessGranted(uint256 indexed propertyId, address indexed account);
    event AccessRevoked(uint256 indexed propertyId, address indexed account);
    event VerifierUpdated(address indexed verifier, bool approved);

    error OnlyAdmin();
    error OnlyOwnerOrVerifier();
    error OnlyVerifier();
    error PropertyNotFound();
    error NotAuthorized();
    error InvalidAddress();

    constructor() {
        admin = msg.sender;
        verifiers[msg.sender] = true;
    }

    modifier onlyAdmin() {
        if (msg.sender != admin) revert OnlyAdmin();
        _;
    }

    modifier propertyExists(uint256 propertyId) {
        if (!properties[propertyId].exists) revert PropertyNotFound();
        _;
    }

    modifier onlyVerifier() {
        if (!verifiers[msg.sender]) revert OnlyVerifier();
        _;
    }

    modifier onlyOwnerOrVerifier(uint256 propertyId) {
        if (properties[propertyId].currentOwner != msg.sender && !verifiers[msg.sender]) {
            revert OnlyOwnerOrVerifier();
        }
        _;
    }

    function setVerifier(address verifier, bool approved) external onlyAdmin {
        if (verifier == address(0)) revert InvalidAddress();
        verifiers[verifier] = approved;
        emit VerifierUpdated(verifier, approved);
    }

    function registerProperty(
        PropertyType propertyType,
        string calldata cadastralNumber,
        string calldata physicalAddress,
        uint256 areaSqM,
        string calldata metadataURI
    ) external returns (uint256 propertyId) {
        propertyId = ++propertyCount;
        properties[propertyId] = PropertyRecord({
            id: propertyId,
            propertyType: propertyType,
            cadastralNumber: cadastralNumber,
            physicalAddress: physicalAddress,
            areaSqM: areaSqM,
            currentOwner: msg.sender,
            ownerVerified: false,
            metadataURI: metadataURI,
            createdAt: block.timestamp,
            updatedAt: block.timestamp,
            exists: true
        });
        propertyAccess[propertyId][msg.sender] = true;
        _pushHistory(propertyId, "REGISTERED", msg.sender, address(0), msg.sender, 0, "Property created on-chain");
        emit PropertyRegistered(propertyId, msg.sender, cadastralNumber);
    }

    function verifyOwner(uint256 propertyId, bool approved, string calldata note)
        external propertyExists(propertyId) onlyVerifier
    {
        properties[propertyId].ownerVerified = approved;
        properties[propertyId].updatedAt = block.timestamp;
        _pushHistory(
            propertyId,
            approved ? "OWNER_VERIFIED" : "OWNER_REJECTED",
            msg.sender,
            properties[propertyId].currentOwner,
            properties[propertyId].currentOwner,
            0,
            note
        );
        emit OwnerVerified(propertyId, msg.sender, approved);
    }

    function transferProperty(uint256 propertyId, address newOwner, uint256 salePrice, string calldata note)
        external propertyExists(propertyId) onlyOwnerOrVerifier(propertyId)
    {
        if (newOwner == address(0)) revert InvalidAddress();
        address oldOwner = properties[propertyId].currentOwner;
        properties[propertyId].currentOwner = newOwner;
        properties[propertyId].ownerVerified = false;
        properties[propertyId].updatedAt = block.timestamp;
        propertyAccess[propertyId][newOwner] = true;
        _pushHistory(propertyId, "TRANSFERRED", msg.sender, oldOwner, newOwner, salePrice, note);
        emit PropertyTransferred(propertyId, oldOwner, newOwner, salePrice);
    }

    function addDocument(uint256 propertyId, string calldata name, string calldata documentURI, bytes32 documentHash)
        external propertyExists(propertyId) onlyOwnerOrVerifier(propertyId)
    {
        propertyDocuments[propertyId].push(
            PropertyDocument({
                name: name,
                documentURI: documentURI,
                documentHash: documentHash,
                uploadedBy: msg.sender,
                uploadedAt: block.timestamp
            })
        );
        properties[propertyId].updatedAt = block.timestamp;
        _pushHistory(propertyId, "DOCUMENT_ADDED", msg.sender, properties[propertyId].currentOwner, properties[propertyId].currentOwner, 0, name);
        emit DocumentAdded(propertyId, name, msg.sender);
    }

    function grantAccess(uint256 propertyId, address account)
        external propertyExists(propertyId) onlyOwnerOrVerifier(propertyId)
    {
        if (account == address(0)) revert InvalidAddress();
        propertyAccess[propertyId][account] = true;
        _pushHistory(propertyId, "ACCESS_GRANTED", msg.sender, properties[propertyId].currentOwner, properties[propertyId].currentOwner, 0, "Viewer approved");
        emit AccessGranted(propertyId, account);
    }

    function revokeAccess(uint256 propertyId, address account)
        external propertyExists(propertyId) onlyOwnerOrVerifier(propertyId)
    {
        propertyAccess[propertyId][account] = false;
        _pushHistory(propertyId, "ACCESS_REVOKED", msg.sender, properties[propertyId].currentOwner, properties[propertyId].currentOwner, 0, "Viewer removed");
        emit AccessRevoked(propertyId, account);
    }

    function canAccessPropertyData(uint256 propertyId, address account)
        public view propertyExists(propertyId) returns (bool)
    {
        return account == admin || verifiers[account] || propertyAccess[propertyId][account];
    }

    function getProperty(uint256 propertyId)
        external view propertyExists(propertyId) returns (PropertyRecord memory)
    {
        if (!canAccessPropertyData(propertyId, msg.sender)) revert NotAuthorized();
        return properties[propertyId];
    }

    function getPropertyDocuments(uint256 propertyId)
        external view propertyExists(propertyId) returns (PropertyDocument[] memory)
    {
        if (!canAccessPropertyData(propertyId, msg.sender)) revert NotAuthorized();
        return propertyDocuments[propertyId];
    }

    function getPropertyHistory(uint256 propertyId)
        external view propertyExists(propertyId) returns (PropertyHistoryEntry[] memory)
    {
        if (!canAccessPropertyData(propertyId, msg.sender)) revert NotAuthorized();
        return propertyHistory[propertyId];
    }

    function _pushHistory(
        uint256 propertyId,
        string memory action,
        address actor,
        address fromOwner,
        address toOwner,
        uint256 price,
        string memory note
    ) internal {
        propertyHistory[propertyId].push(
            PropertyHistoryEntry({
                action: action,
                actor: actor,
                fromOwner: fromOwner,
                toOwner: toOwner,
                price: price,
                note: note,
                timestamp: block.timestamp
            })
        );
    }
}
