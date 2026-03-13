# 🎮 CHESS ADMIN PANEL: Master Control Online


[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![Node.js Version](https://img.shields.io/badge/Node.js-20.x-green.svg)](https://nodejs.org/)
[![React Version](https://img.shields.io/badge/React-19.x-61DAFB.svg)](https://reactjs.org/)
[![Database: MongoDB](https://img.shields.io/badge/Database-MongoDB-47A248?logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![UI: Shadcn/UI](https://img.shields.io/badge/UI-Shadcn%2FUI-black?logo=shadcnui&logoColor=white)](https://ui.shadcn.com/)

**CHESS ADMIN PANEL** is a professional-grade Chess Management & Tournament Operations Platform. Designed for tournament organizers who require a "Command Center" approach to chess event orchestration, this system provides deep administrative oversight, real-time tracking, and advanced technical control through a stunning glassmorphic, high-tech interface.

---

## 💎 Premium Features

### 🏆 🛡️ Strategic Tournament Orchestration
*   **Live Brackets**: Dynamic tournament tree visualization supporting Round of 16 to the Grand Final.
*   **Real-time Leaderboards**: Precision ELO tracking and live standings with performance analytics.
*   **Automated Pairings**: One-click round initialization and status synchronization.
*   **Live Moderation**: "God Mode" administrative intervention for ongoing matches.

### 🕹️ 👮 Administrative "Master Control"
*   **Operator Registry**: Centralized management of "Tactical Operators" (Players) with deep profile insights.
*   **Intelligence Dashboard**: Real-time system monitoring including hardware stats (CPU/RAM/Uptime).
*   **Scheduled Tasks**: Built-in task manager for automated cleanup, broadcasts, and system maintenance.
*   **API Key Management**: Secure, scoped access control for external integrations.
*   **Audit Logging**: Military-grade tracking of every administrative action for total accountability.

### 📊 📈 Advanced Analytics & Intelligence
*   **Threat Detection**: Real-time monitoring of connection health and system security.
*   **Visual Reports**: Interactive charts (Recharts) for tournament participation and system growth.
*   **Engine Oversight**: Integration with Stockfish 17 for game analysis and anti-cheat validation.

### 🔐 🛡️ Security & Reliability
*   **2FA Command Guard**: Integrated TOTP/QR code authentication for all high-clearance (Admin) accounts.
*   **Secure Auth**: Multi-layered JWT authentication with rate-limiting and XSS protection.
*   **Pure MongoDB/Mongoose**: High-performance data layer optimized for complex chess state management.

---   

## 🛠️ Technical Architecture

### 🏙️ **Frontend Interface**
- **Core**: React 19 + Vite (Next-generation build tool)
- **Styling**: Tailwind CSS (Prism Arctic Theme)
- **UI Components**: Shadcn/UI + Radix Primitives
- **Animations**: Framer Motion for high-fidelity micro-interactions
- **State/Data**: TanStack Query (React Query) + Context API
- **Charts**: Recharts for tactical data visualization

### 🗄️ **Backend Infrastructure**
- **Runtime**: Node.js + Express (Hardened for Production)
- **Database**: MongoDB (Mongoose ODM)
- **Real-time**: Socket.IO for live bracket and status updates
- **Auth**: JWT + Bcrypt + OTPLib (2FA)
- **Background Jobs**: BullMQ + Redis for asynchronous task processing
- **Security**: Helmet, HPP, Rate-Limiting, and Mongo-Sanitize

---

## 📥 Deployment Guide

### 1. Prerequisites
- **Node.js** (v18.x or higher)
- **MongoDB** (Local or Atlas)
- **Redis** (Required for background workers)

### 2. Standard Installation
```bash
# Clone the tactical repository
git clone https://github.com/Riyank2005/admin_panel.git
cd chess-master-control

# Install dependencies (Unified approach)
npm install
```

### 3. Environment Configuration
Create a `.env` file in the root directory based on the following template:
```env
# ----- DATABASE -----
MONGO_URI=mongodb://localhost:27017/nexus_pro

# ----- SERVER -----
PORT=5001
VITE_API_URL=http://localhost:5001

# ----- AUTH -----
JWT_SECRET=your_super_secret_high_clearance_key

# ----- EMAIL (Nodemailer) -----
EMAIL_SERVICE=gmail
EMAIL_USER=admin@example.com
EMAIL_PASS=your_app_password

# ----- REAL-TIME -----
REDIS_URL=redis://localhost:6379
```

### 4. System Launch
```bash
# Start the full ecosystem (Frontend + Backend)
npm run dev

# Start Backend Server Only
npm run server

# Run Production Build
npm run build
```

---

## 📂 Project Structure

```te/xt
├──- backend/            # Express.js Server & Logic
│   ├── controllers/    # Request Handlers
│   ├── middleware/     # Security & Validation
│   ├── models/         # Mongoose Data Schemas
│   ├── routes/         # API Endpoint Definitions
│   ├── socket/         # WebSocket Event Handlers
│   └── workers/        # Background Job Handlers (BullMQ)
├── src/                # Vite + React Frontend
│   ├── components/     # Atomic UI Elements
│   ├── pages/          # Full Screen Views (Dashboard, Tournaments, etc.)
│   ├── context/        # Global State Management
│   └── hooks/          # Reusable React Logic
└── public/             # Static Tactical Assets
```

---

## 🚦 Strategic Roadmap
- [x] Phase 1: High-Tech UI & Framework Implementation
- [x] Phase 2: Tournament Bracketing & Real-time Sockets
- [x] Phase 3: Admin Master Control & 2FA Security
- [ ] Phase 4: Stockfish 17 Integration for Anti-Cheat Analytics (In Progress)
- [ ] Phase 5: Global ELO Federation System (Upcoming)

---

## ⚖️ License
Distributed under the **MIT License**. See `LICENSE` for more information.

---

**Developed by [Riyank2005](https://github.com/Riyank2005) for the Next Generation of Professional Chess Coordination.**

> [!IMPORTANT]
> This platform is a "Master Control" interface. All administrative actions are recorded in the system audit logs for security purposes.

