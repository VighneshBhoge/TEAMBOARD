const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const User = require('../models/User');

// @route   GET api/users
// @desc    Get all users (for assignment dropdown)
// @access  Private
router.get('/', auth, async (req, res) => {
    try {
        const users = await User.find().select('name email');
        res.json(users);
    } catch (err) {
        console.error('Get users error:', err);
        res.status(500).json({ msg: 'Server error' });
    }
});

module.exports = router;
