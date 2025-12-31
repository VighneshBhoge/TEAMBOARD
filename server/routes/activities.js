const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Activity = require('../models/Activity');

// @route   GET api/activities
// @desc    Get recent activities (last 20)
// @access  Private
router.get('/', auth, async (req, res) => {
    try {
        const activities = await Activity.find()
            .populate('user', 'name')
            .populate('task', 'title')
            .sort({ createdAt: -1 })
            .limit(20);
        res.json(activities);
    } catch (err) {
        console.error('Get activities error:', err);
        res.status(500).json({ msg: 'Server error' });
    }
});

module.exports = router;
