# TeamBoard - Simple Real-time Task Board

A simplified real-time collaborative task board built with React, Node.js, Express, MongoDB, and Socket.io.

## Features

- **Authentication**: Email/Password login (JWT).
- **Real-time Collaboration**: Updates (Task Create, Move, Edit, Delete) are reflected instantly across all connected clients.
- **Drag and Drop**: Move tasks between "To Do", "In Progress", and "Done" columns.
- **Live User Count**: See how many users are currently online.
- **Responsiveness**: Mobile-friendly design.
- **Minimal UI**: Clean aesthetic using standard CSS.

## Prerequisites

- Node.js (v14+)
- MongoDB (Local or Atlas)

## Setup & Running

### Backend (Server)

1. Navigate to the server directory:
   ```bash
   cd server
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Configure Environment:
   - A `.env` file has been created for you with default values.
   - If using a local MongoDB, ensure it's running.
   - If using MongoDB Atlas, update `MONGO_URI` in `.env`.
4. Start the server:
   ```bash
   npm run dev
   ```
   Server runs on `http://localhost:5000`.

### Frontend (Client)

1. Navigate to the client directory:
   ```bash
   cd client
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```
   Client runs on `http://localhost:5173`.

## Usage

1. Register a new account.
2. Log in.
3. Create tasks using the "New Task" button.
4. Drag and drop tasks to change status.
5. Open the app in a second browser window/tab to see real-time updates!

## Design Decisions

- **Simplified Stack**: Using minimal dependencies (no Redux, no heavy UI framework) to keep it lightweight.
- **Shared Board**: All users view and edit the same board to demonstrate collaboration.
- **Socket.io**: Used for all real-time state synchronization.
