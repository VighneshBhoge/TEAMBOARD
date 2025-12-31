const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Comment = require('../models/Comment');
const Activity = require('../models/Activity');

// @route   GET api/comments/:taskId
// @desc    Get comments for a task
// @access  Private
router.get('/:taskId', auth, async (req, res) => {
    try {
        const comments = await Comment.find({ task: req.params.taskId })
            .populate('author', 'name')
            .sort({ createdAt: 1 });
        res.json(comments);
    } catch (err) {
        console.error('Get comments error:', err);
        res.status(500).json({ msg: 'Server error' });
    }
});

// @route   POST api/comments/:taskId
// @desc    Add comment to a task
// @access  Private
router.post('/:taskId', auth, async (req, res) => {
    try {
        const { content } = req.body;

        if (!content || !content.trim()) {
            return res.status(400).json({ msg: 'Comment content is required' });
        }

        const newComment = new Comment({
            content: content.trim(),
            task: req.params.taskId,
            author: req.user.id
        });

        const comment = await newComment.save();
        const populatedComment = await Comment.findById(comment._id).populate('author', 'name');

        // Create activity
        const activity = new Activity({
            action: 'commented',
            description: `commented on a task`,
            task: req.params.taskId,
            user: req.user.id
        });
        await activity.save();

        // Emit to all connected users
        const io = req.app.get('io');
        io.emit('newComment', { taskId: req.params.taskId, comment: populatedComment });

        res.json(populatedComment);
    } catch (err) {
        console.error('Add comment error:', err);
        res.status(500).json({ msg: 'Server error' });
    }
});

// @route   DELETE api/comments/:id
// @desc    Delete a comment
// @access  Private
router.delete('/:id', auth, async (req, res) => {
    try {
        const comment = await Comment.findById(req.params.id);

        if (!comment) {
            return res.status(404).json({ msg: 'Comment not found' });
        }

        // Only author can delete
        if (comment.author.toString() !== req.user.id) {
            return res.status(401).json({ msg: 'Not authorized' });
        }

        await Comment.findByIdAndDelete(req.params.id);

        const io = req.app.get('io');
        io.emit('commentDeleted', { taskId: comment.task, commentId: req.params.id });

        res.json({ msg: 'Comment deleted' });
    } catch (err) {
        console.error('Delete comment error:', err);
        res.status(500).json({ msg: 'Server error' });
    }
});

module.exports = router;
