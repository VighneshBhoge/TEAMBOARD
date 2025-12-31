const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const http = require('http');
const socketIo = require('socket.io');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const app = express();
const server = http.createServer(app);

// Cors configuration for Socket.io
const io = socketIo(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST", "PUT", "DELETE"]
    }
});

// Middleware
app.use(cors());
app.use(express.json());

// Share io instance
app.set('io', io);

// Database Connection
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/teamboard';

mongoose.connect(MONGO_URI)
    .then(() => console.log('MongoDB Connected'))
    .catch(err => {
        console.error('MongoDB connection error:', err);
        console.log('Ensure you have a MongoDB instance running or MONGO_URI set in .env');
    });

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/tasks', require('./routes/tasks'));
app.use('/api/messages', require('./routes/messages'));
app.use('/api/comments', require('./routes/comments'));
app.use('/api/activities', require('./routes/activities'));
app.use('/api/users', require('./routes/users'));

// Root endpoint
app.get('/', (req, res) => {
    res.send('TeamBoard API is running');
});

// Socket.io Logic
let onlineUsers = new Map(); // Map of socket.id -> user info

io.on('connection', (socket) => {
    console.log('New client connected', socket.id);

    // Handle user authentication via socket
    socket.on('authenticate', async (token) => {
        try {
            if (token) {
                const decoded = jwt.verify(token, process.env.JWT_SECRET);
                const User = require('./models/User');
                const user = await User.findById(decoded.user.id).select('name email');
                if (user) {
                    onlineUsers.set(socket.id, {
                        id: user._id,
                        name: user.name,
                        email: user.email
                    });
                    // Broadcast updated online users list
                    io.emit('onlineUsers', {
                        count: onlineUsers.size,
                        users: Array.from(onlineUsers.values())
                    });
                }
            }
        } catch (err) {
            console.log('Socket auth error:', err.message);
        }
    });

    // Emit initial online count
    io.emit('onlineUsers', {
        count: onlineUsers.size,
        users: Array.from(onlineUsers.values())
    });

    // Handle typing indicator
    socket.on('typing', (data) => {
        socket.broadcast.emit('userTyping', data);
    });

    socket.on('stopTyping', (data) => {
        socket.broadcast.emit('userStopTyping', data);
    });

    socket.on('disconnect', () => {
        onlineUsers.delete(socket.id);
        io.emit('onlineUsers', {
            count: onlineUsers.size,
            users: Array.from(onlineUsers.values())
        });
        console.log('Client disconnected', socket.id);
    });
});

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
