# SOWSURE Platform

A decentralized agricultural marketplace platform connecting farmers and buyers with integrated cryptocurrency wallet functionality. Built with React, TypeScript, Supabase, and Ethereum smart contracts.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![React](https://img.shields.io/badge/React-18.3.1-61dafb.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178c6.svg)
![Ethereum](https://img.shields.io/badge/Ethereum-Sepolia-627eea.svg)

## 📋 Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Smart Contracts](#smart-contracts)
- [Database Schema](#database-schema)
- [API Routes](#api-routes)
- [Deployment](#deployment)
- [Contributing](#contributing)

## 🌾 Overview

SOWSURE Wallet (FarmConnect) is a comprehensive agricultural marketplace that enables:

- **Farmers** to list and sell their agricultural products directly to buyers
- **Buyers** to discover, purchase, and manage contracts with farmers
- **Secure Transactions** using Ethereum blockchain and USDT on Sepolia testnet
- **Smart Contract-based** escrow system for trustless transactions

## ✨ Features

### For Farmers
- 📝 Product listing and management
- 📊 Analytics dashboard with sales insights
- 🚚 Shipment tracking
- 💰 Integrated wallet for receiving payments
- 📋 Order management

### For Buyers
- 🛒 Marketplace browsing with search and filters
- 📦 Order placement and tracking
- 📈 Purchase analytics
- 💳 Wallet integration for payments
- 📄 Contract management

### For Administrators
- 👥 User management (farmers & buyers)
- 🖼️ Image slider management
- ⭐ Featured listings management
- 📊 Platform analytics
- 💰 Wallet funding request approvals
- 🔔 Notification management

### Platform Features
- 🔐 Secure authentication with Supabase
- 💬 In-app messaging system
- 🔔 Real-time notifications
- 🌙 Dark mode support
- 📱 Responsive design
- 🔄 Real-time balance updates

## 🛠️ Tech Stack

### Frontend
- **React 18** - UI library
- **TypeScript** - Type safety
- **Vite** - Build tool
- **Tailwind CSS** - Styling
- **React Router DOM** - Routing
- **React Query** - Data fetching
- **Framer Motion** - Animations
- **Lucide React** - Icons
- **Recharts** - Charts and analytics

### Backend & Database
- **Supabase** - Authentication, Database (PostgreSQL), Storage
- **Row Level Security (RLS)** - Data protection

### Blockchain
- **Ethereum (Sepolia Testnet)** - Smart contracts
- **Ethers.js** - Ethereum interactions
- **Solidity** - Smart contract language
- **USDT Token** - Payment currency

### Other Tools
- **CryptoJS** - Wallet encryption
- **QRCode.react** - QR code generation
- **PapaParse** - CSV parsing
- **date-fns** - Date utilities

## 📁 Project Structure

```
SOWSURE/
├── client/                     # Client-side application
│   ├── admin/                  # Admin panel
│   │   ├── components/         # Admin UI components
│   │   ├── hooks/              # Admin-specific hooks
│   │   └── pages/              # Admin pages
│   ├── buyer/                  # Buyer module
│   │   ├── BuyerDashboard.tsx
│   │   ├── BuyerLogin.tsx
│   │   └── BuyerRegister.tsx
│   ├── farmer/                 # Farmer module
│   │   ├── FarmerDashboard.tsx
│   │   ├── FarmerLogin.tsx
│   │   └── FarmerRegister.tsx
│   ├── components/             # Shared components
│   │   ├── chat/               # Chat components
│   │   ├── marketplace/        # Marketplace components
│   │   ├── Navbar/             # Navigation components
│   │   ├── orders/             # Order components
│   │   └── profile/            # Profile components
│   ├── hooks/                  # Custom React hooks
│   ├── lib/                    # Utilities and helpers
│   ├── pages/                  # Page components
│   │   ├── auth/               # Authentication pages
│   │   ├── buyer/              # Buyer-specific pages
│   │   ├── farmer/             # Farmer-specific pages
│   │   ├── shared/             # Shared pages
│   │   └── wallet/             # Wallet pages
│   ├── services/               # API services
│   └── types/                  # TypeScript types
├── contract/                   # Smart contracts
│   ├── contract.sol            # Solidity contract
│   ├── AgriculturalContract.ts # Contract TypeScript interface
│   └── abi/                    # Contract ABI
├── server/                     # Server-side code
│   └── database/               # Database utilities
├── src/                        # Main source directory
│   ├── App.tsx                 # Main application component
│   ├── routes.ts               # Route definitions
│   ├── components/             # Core components
│   └── context/                # React contexts
├── supabase/                   # Supabase configuration
│   └── migrations/             # Database migrations
└── Configuration files
```

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn
- Supabase account
- Ethereum wallet (for testing)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/sowsure-wallet.git
   cd sowsure
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   ```
   Fill in the required environment variables (see [Environment Variables](#environment-variables))

4. **Run database migrations**
   - Apply the SQL migrations in `supabase/migrations/` to your Supabase project

5. **Start the development server**
   ```bash
   npm run dev
   ```

6. **Open your browser**
   Navigate to `http://localhost:5173`

## 🔐 Environment Variables

Copy `.env.example` to `.env` (git-ignored) and fill in the values. Everything prefixed `VITE_` is
visible in the browser, so never put the Supabase service role key here. It is used only by the
`admin-delete-user` Edge Function, where Supabase provides it automatically.

Wallet keys are encrypted by the `wallet` Edge Function, which needs the `WALLET_ENCRYPTION_KEY_V1`
secret. See [docs/wallet-reencryption.md](docs/wallet-reencryption.md).

```env
# Supabase Configuration
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key

# Ethereum/Blockchain Configuration
VITE_PUBLIC_ALCHEMY_RPC_URL=your_alchemy_rpc_url
VITE_PUBLIC_ALCHEMY_WS_URL=your_alchemy_websocket_url

# Smart Contract Addresses (Sepolia)
VITE_CONTRACT_ADDRESS=your_deployed_contract_address
VITE_USDT_CONTRACT_ADDRESS=0xaA8E23Fb1079EA71e0a56F48a2aA51851D8433D0
```

## 📜 Smart Contracts

### Agricultural Contract

The platform uses an Ethereum smart contract for handling agricultural transactions:

**Key Features:**
- Escrow-based payment system
- 20% advance payment mechanism
- 5% platform fee
- 7-day confirmation period
- Dispute resolution system

**Contract States:**
- `PENDING` - Contract created, awaiting funding
- `FUNDED` - Buyer has deposited funds
- `IN_PROGRESS` - Contract is active
- `COMPLETED` - Both parties confirmed
- `DISPUTED` - Dispute raised
- `RESOLVED` - Dispute resolved
- `CANCELLED` - Contract cancelled

**Key Functions:**
- `createSellContract()` - Farmer creates a sell contract
- `depositFunds()` - Buyer deposits funds to escrow
- `confirmDelivery()` - Farmer confirms delivery
- `confirmReceipt()` - Buyer confirms receipt
- `raiseDispute()` - Either party raises a dispute
- `resolveDispute()` - Owner resolves disputes

## 🗄️ Database Schema

### Main Tables

| Table | Description |
|-------|-------------|
| `farmers` | Farmer profiles with KYC details |
| `buyers` | Buyer profiles with business details |
| `products` | Agricultural product listings |
| `wallets` | User cryptocurrency wallets |
| `wallet_transactions` | Transaction history |
| `wallet_funding_requests` | Funding request management |
| `orders` | Order management |
| `messages` | In-app messaging |
| `notifications` | User notifications |
| `site_settings` | Platform configuration |

### Security
- Row Level Security (RLS) enabled on all tables
- User-specific access policies
- Encrypted wallet private keys

## 🛣️ API Routes

### Public Routes
- `/` - Home page
- `/farmer/login` - Farmer login
- `/farmer/register` - Farmer registration
- `/buyer/login` - Buyer login
- `/buyer/register` - Buyer registration

### Farmer Routes (Protected)
- `/farmer/dashboard` - Farmer dashboard
- `/farmer/products` - Product management
- `/farmer/orders` - Order management
- `/farmer/shipments` - Shipment tracking
- `/farmer/analytics` - Sales analytics

### Buyer Routes (Protected)
- `/buyer/dashboard` - Buyer dashboard
- `/buyer/products` - Browse products
- `/buyer/orders` - Order history
- `/buyer/wallet` - Wallet management
- `/buyer/analytics` - Purchase analytics

### Shared Routes (Protected)
- `/marketplace` - Product marketplace
- `/profile/:type/:id` - User profiles
- `/product/:id` - Product details
- `/settings` - User settings
- `/messages` - Messaging
- `/notifications` - Notifications
- `/transactions` - Transaction history
- `/contracts` - Contract management

### Admin Routes (Protected)
- `/admin/login` - Admin login
- `/admin` - Admin dashboard
- `/admin/farmers` - Farmer management
- `/admin/buyers` - Buyer management
- `/admin/analytics` - Platform analytics
- `/admin/wallet/requests` - Funding requests

## 🚢 Deployment

### Netlify Deployment

The project is configured for Netlify deployment:

1. Connect your repository to Netlify
2. Set build command: `npm run build`
3. Set publish directory: `dist`
4. Configure environment variables in Netlify dashboard

### Build Commands

```bash
# Development
npm run dev

# Production build
npm run build

# Preview production build
npm run preview

# Linting
npm run lint
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgements

- [React](https://reactjs.org/)
- [Supabase](https://supabase.com/)
- [Ethereum](https://ethereum.org/)
- [Tailwind CSS](https://tailwindcss.com/)
- [Vite](https://vitejs.dev/)

---

Built with ❤️ for the agricultural community
