# IOTA Marketplace dApp

A decentralized marketplace built on IOTA blockchain where users can create, list, and trade digital assets using Move smart contracts.

## 🚀 Quick Start

```bash
# Install dependencies
npm install --legacy-peer-deps

# Deploy your contract
npm run iota-deploy

# Start development server
npm run dev
```

Visit `http://localhost:3000` to access the marketplace.

---

## 📋 Table of Contents

- [Project Overview](#-project-overview)
- [Smart Contract](#-smart-contract)
- [Project Structure](#-project-structure)
- [Contract Logic](#-contract-logic)
- [Frontend Integration](#-frontend-integration)
- [Deployment](#-deployment)
- [Security Model](#-security-model)

---

## 🎯 Project Overview

This marketplace dApp enables users to:

- **Create Digital Assets** with name, description, and price
- **List Assets** on a shared marketplace for others to purchase
- **Delist Assets** to remove them from the marketplace
- **Buy Assets** using IOTA tokens
- **View Owned Assets** in a personalized dashboard

### Tech Stack

- **Blockchain**: IOTA
- **Smart Contract**: Move language
- **Frontend**: Next.js 16 + React 19
- **UI Library**: Radix UI + TailwindCSS
- **Wallet Integration**: IOTA dApp Kit
- **State Management**: TanStack Query

---

## 📜 Smart Contract

### Contract Address

**Package ID**: `0x353ba2981112a58637c5434a6688b45130a84b191e40d44ae34bede598e8213a` (testnet)

Your deployed contract details:

- **File**: `lib/config.ts`
- **Network**: IOTA Testnet/Mainnet

To verify your deployed contract:

```bash
# Check the config file
cat lib/config.ts
```

### Contract Module

- **Module**: `marketplace::contract`
- **Location**: `contract/marketplace/sources/marketplace.move`

---

## 📁 Project Structure

```
marketplace/
├── app/                          # Next.js application
│   ├── page.tsx                  # Main marketplace page
│   ├── layout.tsx                # Root layout with providers
│   └── globals.css               # Global styles
│
├── components/                   # React components
│   ├── sample.tsx                # Main marketplace UI component
│   ├── Wallet-connect.tsx        # Wallet connection button
│   └── Provider.tsx              # IOTA provider wrapper
│
├── hooks/                        # Custom React hooks
│   └── useContract.ts            # Marketplace contract interactions
│
├── lib/                          # Configuration
│   └── config.ts                 # Network and package configuration
│
├── contract/                     # Move smart contracts
│   └── marketplace/
│       ├── Move.toml             # Move package manifest
│       └── sources/
│           └── marketplace.move  # Marketplace smart contract
│
├── scripts/                      # Deployment scripts
│   ├── iota-deploy-wrapper.js   # Contract deployment
│   └── iota-generate-prompt-wrapper.js
│
└── public/                       # Static assets
```

---

## 🔧 Contract Logic

### Core Data Structures

#### 1. **Asset** Struct

Represents a tradeable digital asset.

```move
public struct Asset has key, store {
    id: UID,
    name: vector<u8>,           // Asset name
    description: vector<u8>,    // Asset description
    price: u64,                 // Price in nano IOTA
    owner: address,             // Current owner address
}
```

#### 2. **Listing** Struct

Wraps an asset when listed on the marketplace.

```move
public struct Listing has key, store {
    id: UID,
    asset_id: ID,               // Reference to asset ID
    asset: Asset,               // The actual asset
    seller: address,            // Seller's address
    price: u64,                 // Listing price
}
```

#### 3. **Marketplace** Struct

Shared object that manages all listings.

```move
public struct Marketplace has key {
    id: UID,
    listing_count: u64,         // Total number of active listings
}
```

### Key Functions

#### **create()** - Initialize Marketplace

```move
public fun create(ctx: &mut TxContext)
```

Creates and shares a new marketplace instance. Can be called by anyone.

#### **create_asset()** - Mint New Asset

```move
public entry fun create_asset(
    name: vector<u8>,
    description: vector<u8>,
    price: u64,
    ctx: &mut TxContext
)
```

Creates a new asset and transfers ownership to the caller.

#### **list_asset()** - List Asset for Sale

```move
public entry fun list_asset(
    marketplace: &mut Marketplace,
    asset: Asset,
    ctx: &mut TxContext
)
```

Lists an owned asset on the marketplace. Validates ownership before listing.

**Validations:**

- Caller must be the asset owner
- Asset cannot already be listed

#### **delist_asset()** - Remove from Marketplace

```move
public entry fun delist_asset(
    marketplace: &mut Marketplace,
    asset_id: ID,
    ctx: &mut TxContext
)
```

Removes a listing and returns the asset to the seller.

**Validations:**

- Asset must be listed
- Caller must be the original seller

#### **buy_asset()** - Purchase Listed Asset

```move
public entry fun buy_asset(
    marketplace: &mut Marketplace,
    asset_id: ID,
    payment: Coin<IOTA>,
    ctx: &mut TxContext
)
```

Purchases a listed asset, transferring payment to seller and asset to buyer.

**Validations:**

- Asset must be listed
- Payment must be >= listing price

**Effects:**

- Payment transferred to seller
- Asset ownership transferred to buyer
- Listing removed from marketplace

### View Functions

```move
// Asset information
public fun get_asset_name(asset: &Asset): vector<u8>
public fun get_asset_description(asset: &Asset): vector<u8>
public fun get_asset_price(asset: &Asset): u64
public fun get_asset_owner(asset: &Asset): address

// Marketplace information
public fun get_listing_count(marketplace: &Marketplace): u64
public fun is_listed(marketplace: &Marketplace, asset_id: ID): bool
public fun get_listing_seller(marketplace: &Marketplace, asset_id: ID): address
public fun get_listing_price(marketplace: &Marketplace, asset_id: ID): u64
```

---

## 🖥️ Frontend Integration

### **useContract.ts** Hook

Main hook for contract interactions:

```typescript
const { actions, state, marketplaceId, ownedAssets } = useContract();

// Actions
actions.createMarketplace(); // Initialize marketplace
actions.createAsset(name, desc, price); // Create new asset
actions.listAsset(assetId); // List asset for sale
actions.delistAsset(assetId); // Remove from marketplace
actions.buyAsset(assetId, price); // Purchase asset
actions.refreshAssets(); // Reload owned assets

// State
state.isLoading; // Transaction in progress
state.isPending; // Wallet signature pending
state.hash; // Transaction hash
state.error; // Error object if any

// Data
marketplaceId; // Shared marketplace ID
ownedAssets; // Array of user's assets
```

### Component Structure

**sample.tsx** - Main marketplace component:

- Marketplace initialization
- Asset creation form
- Owned assets display with list buttons
- Transaction status and error handling

---

## 🚀 Deployment

### 1. Deploy Contract

```bash
npm run iota-deploy
```

This will:

1. Compile the Move contract
2. Deploy to IOTA network
3. Update `lib/config.ts` with package ID
4. Create/update marketplace instance

### 2. Start Development

```bash
npm run dev
```

### 3. Connect Wallet

- Use IOTA wallet browser extension
- Switch to the correct network (testnet/mainnet)
- Fund wallet with test IOTA tokens

---

## 🔒 Security Model

### Access Control

**✅ Protected:**

- **Listings** - Stored as dynamic fields, only modifiable by this contract
- **Ownership Validation** - All operations verify caller is the rightful owner
- **Payment Verification** - Buy function ensures sufficient payment

**Dynamic Field Storage:**

```move
// Listings stored securely in marketplace
df::add(&mut marketplace.id, asset_id, listing);
```

External modules **cannot**:

- Modify marketplace data
- Access dynamic fields directly
- Bypass ownership checks
- Call non-public functions

### Entry Function Protection

Functions marked `public entry fun`:

- Can only be called from transactions
- Cannot be called by other Move modules
- Ensures all operations go through validation logic

### Type Safety

Move's type system ensures:

- Structs can only be constructed/destructed by defining module
- No `store` ability on Marketplace = Can't be moved to other modules
- Assets have `store` = Users can transfer after purchase

---

## 📚 Learn More

- [IOTA Documentation](https://wiki.iota.org/)
- [Move Language Book](https://move-language.github.io/move/)
- [IOTA dApp Kit](https://github.com/iotaledger/dapp-kit)
- [Next.js Documentation](https://nextjs.org/docs)

---

## 📄 License

MIT
