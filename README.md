# 🚚 Order Tracking Application - MERN Stack

[![Node.js](https://img.shields.io/badge/Node.js-18.x-green)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-18.x-blue)](https://reactjs.org/)
[![MongoDB](https://img.shields.io/badge/MongoDB-7.x-green)](https://www.mongodb.com/)
[![Socket.io](https://img.shields.io/badge/Socket.io-4.x-black)](https://socket.io/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

A complete MERN stack application that includes:

- JWT Authentication  
- Role-based Access (User / Dealer)  
- Real-time updates using Socket.io  
- Order & Item Management  
- MongoDB Aggregation  
- React Frontend with Context API  

---

## 📌 Table of Contents
- [Overview](#overview)
- [Concepts Covered](#concepts-covered)
- [Features](#features)
- [Folder Structure](#folder-structure)
- [Prerequisites](#prerequisites)
- [Installation & Setup](#installation--setup)
- [Environment Variables](#environment-variables)
- [Running the Project](#running-the-project)
- [API Endpoints](#api-endpoints)
- [Socket Events](#socket-events)
- [Troubleshooting](#troubleshooting)
- [Learning Outcomes](#learning-outcomes)

---

## 🎯 Overview

This project demonstrates a complete real-world **Order Tracking System** using the MERN stack.

Users can create orders, and Dealers can accept/update them with real-time updates powered by **Socket.io**.

---

## 🛠️ Technologies Used

### Backend
- **Node.js** - JavaScript runtime
- **Express.js** - Web framework for Node.js
- **MongoDB** - NoSQL database
- **Mongoose** - MongoDB object modeling
- **Socket.io** - Real-time bidirectional communication
- **JWT** - JSON Web Tokens for authentication
- **bcryptjs** - Password hashing

### Frontend
- **React** - JavaScript library for building user interfaces
- **Vite** - Fast build tool and development server
- **React Router** - Declarative routing for React
- **Axios** - HTTP client for API requests
- **Socket.io Client** - Real-time client library
- **Tailwind CSS** - Utility-first CSS framework

### Development Tools
- **Nodemon** - Auto-restart for Node.js
- **ESLint** - Code linting
- **Git** - Version control

---

## � Concepts Covered

### Backend (Node.js + Express)
- Project setup
- Routing & middleware
- CORS configuration
- JWT Authentication
- Role-based authorization
- MongoDB connection
- Error handling

### MongoDB (Mongoose)
- Models for User, Order, Item
- Stock management
- Aggregation pipelines

### Real-time (Socket.io)
- Broadcasting order updates
- Dealer/User rooms
- Live order tracking

### Frontend (React + Vite)
- Auth Context API
- Login / Registration
- User & Dealer dashboards
- Axios API integration
- Real-time Socket.io client

---

## ✨ Features

| Feature | Description |
|--------|-------------|
| 🔐 Authentication | JWT-based login/register |
| 👥 Roles | User & Dealer, with separate dashboards |
| 🛒 Order Management | Users create orders |
| 📦 Item Management | Dealers add/update/delete items |
| 📡 Real-time Tracking | Updates via Socket.io |
| 📊 Aggregation | Status summary, count by status |
| 🔧 CRUD | Orders + Items |
| 🛑 Error Handling | Friendly messages + backend logs |

---

## 📁 Folder Structure
OrderTracking/
│
├── Backend/
│   ├── config/
│   │   └── db.js              # MongoDB connection logic
│   ├── middleware/
│   │   └── auth.js            # JWT authentication middleware
│   ├── models/
│   │   ├── User.js            # User model (with roles)
│   │   ├── Order.js           # Order model (with status history)
│   │   └── Item.js            # Item model (with stock)
│   ├── routes/
│   │   ├── auth.js            # Authentication routes
│   │   ├── orders.js          # Order routes (user/dealer specific)
│   │   └── items.js           # Item routes (dealer specific)
│   ├── socket.js              # Socket.io configuration for real-time
│   ├── .env                   # Environment variables (not in git)
│   ├── .gitignore             # Git ignore file
│   ├── index.js               # Main server file
│   └── package.json           # Backend dependencies
│
├── Frontend/
│   ├── public/
│   │   └── index.html         # HTML entry point
│   ├── src/
│   │   ├── components/
│   │   │   ├── LiveOrderMap.jsx # Real-time order tracking map (if applicable)
│   │   │   └── LocationPicker.jsx # Location selection component
│   │   ├── context/
│   │   │   └── AuthContext.jsx # Authentication state management
│   │   ├── hooks/
│   │   │   └── socket.js      # Socket.io hook for real-time
│   │   ├── pages/
│   │   │   ├── Login.jsx      # Login page
│   │   │   ├── Register.jsx   # Registration page
│   │   │   ├── UserDashboard.jsx # User order view
│   │   │   └── DealerDashboard.jsx # Dealer management dashboard
│   │   ├── App.jsx            # Main React app with routing
│   │   ├── App.css            # App styling
│   │   ├── index.css          # Global styles
│   │   └── main.jsx           # React entry point
│   ├── .gitignore
│   ├── vite.config.js         # Vite configuration
│   └── package.json           # Frontend dependencies
│
└── README.md                  # Project documentation

## 🔧 Prerequisites
Before running this project, make sure you have:
- Node.js (v14 or higher) - Download
- npm or yarn package manager
- MongoDB (local or Atlas free tier) - Sign Up
- Git (optional) - Download

💻 Installation & Setup
Step 1: Clone or Download the Project
# Clone the repository
git clone 
cd OrderTracking

# OR download and extract the ZIP file
Step 2: Backend Setup
# Navigate to backend folder
cd Backend

# Install dependencies
npm install
Backend Dependencies:
- express: Web framework
- mongoose: MongoDB ODM
- dotenv: Environment variable management
- cors: Cross-Origin Resource Sharing
- jsonwebtoken: JWT authentication
- bcryptjs: Password hashing
- socket.io: Real-time communication
- nodemon: Auto-restart development server (dev dependency)

Step 3: Frontend Setup
# Open a new terminal and navigate to frontend folder
cd Frontend

# Install dependencies
npm install
Frontend Dependencies:
- react: UI library
- react-dom: React DOM rendering
- react-router-dom: Routing for React
- axios: HTTP client for API calls
- socket.io-client: Real-time client
- Tailwind CSS: Utility-first CSS framework (via CDN)

🔐 Environment Variables
Backend (.env)
Create a .env file in the Backend folder:

# Server Configuration
PORT=3000
NODE_ENV=development

# MongoDB Configuration
MONGO_URI=mongodb://localhost:27017/ordertracking

# JWT Configuration
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production

# Client Origin (for CORS)
CLIENT_ORIGIN=http://localhost:5173
How to get MongoDB URI:
1. For local: Install MongoDB and use the default URI.
2. For Atlas: Go to MongoDB Atlas, create a free cluster, click "Connect" → "Connect your application", copy the string, replace <username>, <password>.

Frontend (.env) - Optional, if needed for API base URL:
VITE_API_URL=http://localhost:3000

🚀 Running the Project
Option 1: Run Both Servers Separately (Recommended for Development)
Terminal 1 - Backend:

cd Backend
npm run dev
# Server will start on http://localhost:3000
Terminal 2 - Frontend:

cd Frontend
npm run dev
# React app will open on http://localhost:5173

Option 2: Production Build
Backend:

cd Backend
npm start
Frontend:

cd Frontend
npm run build
# Serve the build folder with a static server (e.g., serve -s dist)

📡 API Endpoints
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/register | Register new user/dealer |
| POST | /api/auth/login | Login |
| GET | /api/auth/me | Get current user (protected) |
| POST | /api/items | Create item (dealer only) |
| GET | /api/items | Get all active items |
| GET | /api/items/dealer/my-items | Get dealer's items |
| PATCH | /api/items/:id | Update item |
| DELETE | /api/items/:id | Delete item |
| POST | /api/orders | Create order (user only) |
| GET | /api/orders | Get user's orders |
| GET | /api/orders/:id | Get single order |
| GET | /api/orders/dealer/pending | Get pending orders (dealer) |
| GET | /api/orders/dealer/my-orders | Get dealer's accepted orders |
| GET | /api/orders/dealer/summary | Get order summary (dealer) |
| PATCH | /api/orders/dealer/:id/accept | Accept order (dealer) |
| PATCH | /api/orders/dealer/:id/status | Update order status (dealer) |
| GET | /api/orders/aggregation/latest-status | Get latest status from history |
| GET | /api/orders/aggregation/count-by-status | Count orders by status |

Example API Responses
Success Response (e.g., GET /api/orders):

{
  "data": [
    {
      "_id": "64f...",
      "items": [...],
      "status": "delivered",
      "createdAt": "2023-09-01T10:00:00.000Z"
    }
  ],
  "meta": {
    "total": 10
  }
}
Error Response:

{
  "message": "Unauthorized",
  "stack": "..."
}

Socket.io Events
Client → Server:
- joinUser: Join user room
- joinDealer: Join dealer room
- joinOrder: Join order room

Server → Client:
- order:created: New order (to dealers)
- order:updated: Status update (to user/order room)

🎨 Functionalities Explained
Backend Functionalities
MongoDB Connection (config/db.js) - Establishes connection to MongoDB using Mongoose - Implements connection options for stability - Handles connection events (connected, error, disconnected)

Express Server (index.js) - Sets up Express application - Configures middleware (CORS, JSON parser, auth) - Defines API routes - Integrates Socket.io - Starts server on specified port

Auth Middleware (middleware/auth.js) - JWT verification and role checks

Routes and Models - Handle CRUD for users, orders, items with role enforcement

Socket.io (socket.js) - Manages real-time rooms and events for order updates

Frontend Functionalities
Auth Context (context/AuthContext.jsx) - Manages login state and token

Pages - Login/Register: Auth forms; UserDashboard: Order viewing; DealerDashboard: Item/order management

Socket Hook (hooks/socket.js) - Connects to backend for real-time notifications

Components - LiveOrderMap/LocationPicker: For tracking (if integrated)

🐛 Troubleshooting
Common Issues
"MongoDB connection failed"

✅ Verify your MONGO_URI in .env
✅ Check username/password for Atlas
✅ Ensure IP is whitelisted in MongoDB Atlas (0.0.0.0/0 for development)
✅ Verify database permissions

"JWT authentication failed"

✅ Check JWT_SECRET in .env
✅ Ensure token is sent in headers (Authorization: Bearer <token>)
✅ Verify user role matches endpoint requirements

"Cannot connect to backend"

✅ Ensure backend is running on port 3000
✅ Check VITE_API_URL in frontend .env (if used)
✅ Verify CORS origin matches frontend URL

"Socket.io connection issues"

✅ Ensure Socket.io server is running
✅ Check network/firewall for port 3000
✅ Verify client connects to correct URL

"Port already in use"

✅ Kill process: lsof -ti:3000 | xargs kill -9 (Mac/Linux)
✅ Or change PORT in backend .env

"Module not found" errors

✅ Run npm install in both Backend and Frontend
✅ Delete node_modules/package-lock.json, then reinstall

React app doesn't update

✅ Clear browser cache (Ctrl+Shift+R or Cmd+Shift+R)
✅ Check console for errors
✅ Verify API/Socket URLs

📝 Additional Notes
Security Best Practices
Never commit .env files to Git
Use strong JWT secrets and MongoDB passwords
Restrict MongoDB Atlas IP whitelist in production
Hash passwords with bcrypt
Use HTTPS in production for Socket.io/JWT

Development Tips
Use nodemon for auto-restarting backend
Enable React Developer Tools for debugging
Check MongoDB logs for queries/aggregation
Use Postman to test API endpoints
Monitor Socket.io events in browser console

📚 Learning Outcomes
After completing this project, you will understand:
- How to structure a MERN stack application with real-time features
- JWT authentication and role-based access control
- MongoDB connection setup, modeling, and aggregation pipelines
- Socket.io for live updates and room management
- React Context for state, routing, and API integration
- Secure environment management and error handling
- Full-stack communication between frontend and backend

📞 Support
If you encounter any issues:
1. Check the Troubleshooting section above
2. Review console logs (backend terminal, browser dev tools)
3. Verify environment variables and dependencies
4. Ensure MongoDB is accessible

Happy Coding! 🚀

Made with ❤️ for learning MERN stack development.
