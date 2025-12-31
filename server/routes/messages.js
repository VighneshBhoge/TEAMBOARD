const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Message = require('../models/Message');

// @route   GET api/messages
// @desc    Get messages (global or private)
// @access  Private
router.get('/', auth, async (req, res) => {
    try {
        const { recipient } = req.query;
        let query;

        if (recipient) {
            // Private messages between current user and recipient
            query = {
                $or: [
                    { sender: req.user.id, recipient: recipient },
                    { sender: recipient, recipient: req.user.id }
                ]
            };
        } else {
            // Global messages (no recipient)
            query = { recipient: null };
        }

        const messages = await Message.find(query)
            .populate('sender', 'name')
            .sort({ createdAt: -1 })
            .limit(50);
        res.json(messages.reverse());
    } catch (err) {
        console.error('Get messages error:', err);
        res.status(500).json({ msg: 'Server error' });
    }
});

// @route   POST api/messages
// @desc    Send a message
// @access  Private
router.post('/', auth, async (req, res) => {
    try {
        const { content, recipient } = req.body;

        if (!content || !content.trim()) {
            return res.status(400).json({ msg: 'Message content is required' });
        }

        const newMessage = new Message({
            content: content.trim(),
            sender: req.user.id,
            recipient: recipient || null
        });

        const message = await newMessage.save();
        await message.populate('sender', 'name');

        // Emit to appropriate users
        const io = req.app.get('io');

        if (recipient) {
            io.emit('privateMessage', message);
        } else {
            io.emit('newMessage', message);
        }

        res.json(message);
    } catch (err) {
        console.error('Send message error:', err);
        res.status(500).json({ msg: 'Server error' });
    }
});

// @route   DELETE api/messages/:id
// @desc    Delete a message
// @access  Private
router.delete('/:id', auth, async (req, res) => {
    try {
        const message = await Message.findById(req.params.id);

        if (!message) {
            return res.status(404).json({ msg: 'Message not found' });
        }

        // Only sender can delete
        if (message.sender.toString() !== req.user.id) {
            return res.status(401).json({ msg: 'Not authorized' });
        }

        await Message.findByIdAndDelete(req.params.id);

        const io = req.app.get('io');
        io.emit('messageDeleted', req.params.id);

        res.json({ msg: 'Message deleted' });
    } catch (err) {
        console.error('Delete message error:', err);
        res.status(500).json({ msg: 'Server error' });
    }
});

module.exports = router;
