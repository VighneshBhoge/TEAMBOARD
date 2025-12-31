const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Task = require('../models/Task');
const Activity = require('../models/Activity');

// Helper to create activity
const createActivity = async (action, description, taskId, userId) => {
    try {
        const activity = new Activity({
            action,
            description,
            task: taskId,
            user: userId
        });
        await activity.save();
    } catch (err) {
        console.error('Failed to create activity:', err);
    }
};

// @route   GET api/tasks
// @desc    Get all tasks (with optional search)
// @access  Private
router.get('/', auth, async (req, res) => {
    try {
        const { search, status, priority } = req.query;
        let query = { status: { $ne: 'archived' } }; // Don't show archived by default

        if (search) {
            query.title = { $regex: search, $options: 'i' };
        }

        if (status && status !== 'all') {
            query.status = status;
        }

        if (priority && priority !== 'all') {
            query.priority = priority;
        }

        const tasks = await Task.find(query)
            .populate('createdBy', 'name')
            .populate('assignedTo', 'name');
        res.json(tasks.sort((a, b) => a.index - b.index));
    } catch (err) {
        console.error('Get tasks error:', err);
        res.status(500).json({ msg: 'Server error', error: err.message });
    }
});

// @route   GET api/tasks/archived
// @desc    Get archived tasks
// @access  Private
router.get('/archived', auth, async (req, res) => {
    try {
        const tasks = await Task.find({ status: 'archived' })
            .populate('createdBy', 'name')
            .populate('assignedTo', 'name')
            .sort({ updatedAt: -1 });
        res.json(tasks);
    } catch (err) {
        console.error('Get archived tasks error:', err);
        res.status(500).json({ msg: 'Server error' });
    }
});

// @route   POST api/tasks
// @desc    Create a task
// @access  Private
router.post('/', auth, async (req, res) => {
    try {
        console.log('Create task request body:', req.body);
        console.log('User from token:', req.user);

        const { title, description, status, index, priority, labels, dueDate, assignedTo } = req.body;

        if (!title) {
            return res.status(400).json({ msg: 'Title is required' });
        }

        if (!req.user || !req.user.id) {
            console.log('No user id in request');
            return res.status(401).json({ msg: 'User not authenticated properly' });
        }

        const newTask = new Task({
            title,
            description: description || '',
            status: status || 'todo',
            index: index || 0,
            priority: priority || 'medium',
            labels: labels || [],
            dueDate: dueDate || null,
            assignedTo: assignedTo || null,
            createdBy: req.user.id
        });

        console.log('New task object:', newTask);

        const task = await newTask.save();
        console.log('Task saved:', task);

        const populatedTask = await Task.findById(task._id)
            .populate('createdBy', 'name')
            .populate('assignedTo', 'name');
        console.log('Populated task:', populatedTask);

        // Create activity
        await createActivity('created', `created task "${title}"`, task._id, req.user.id);

        // Emit event
        const io = req.app.get('io');
        io.emit('taskCreated', populatedTask);

        res.json(populatedTask);
    } catch (err) {
        console.error('Task creation error:', err);
        console.error('Error stack:', err.stack);
        res.status(500).json({ msg: 'Server error', error: err.message });
    }
});

// @route   PUT api/tasks/:id
// @desc    Update a task
// @access  Private
router.put('/:id', auth, async (req, res) => {
    try {
        const { title, description, status, index, priority, labels, dueDate, assignedTo } = req.body;

        const taskFields = {};
        if (title) taskFields.title = title;
        if (description !== undefined) taskFields.description = description;
        if (status) taskFields.status = status;
        if (index !== undefined) taskFields.index = index;
        if (priority) taskFields.priority = priority;
        if (labels !== undefined) taskFields.labels = labels;
        if (dueDate !== undefined) taskFields.dueDate = dueDate;
        if (assignedTo !== undefined) taskFields.assignedTo = assignedTo;
        taskFields.updatedAt = Date.now();

        let task = await Task.findById(req.params.id);

        if (!task) return res.status(404).json({ msg: 'Task not found' });

        const oldStatus = task.status;

        task = await Task.findByIdAndUpdate(
            req.params.id,
            { $set: taskFields },
            { new: true }
        ).populate('createdBy', 'name').populate('assignedTo', 'name');

        const io = req.app.get('io');

        // Determine activity type
        if (status && status !== oldStatus) {
            if (status === 'archived') {
                await createActivity('archived', `archived task "${task.title}"`, task._id, req.user.id);
            } else {
                await createActivity('moved', `moved task "${task.title}" to ${status}`, task._id, req.user.id);
            }
            io.emit('taskMoved', task);
        } else {
            await createActivity('updated', `updated task "${task.title}"`, task._id, req.user.id);
            io.emit('taskUpdated', task);
        }

        res.json(task);
    } catch (err) {
        console.error('Task update error:', err);
        res.status(500).json({ msg: 'Server error', error: err.message });
    }
});

// @route   PUT api/tasks/:id/restore
// @desc    Restore an archived task
// @access  Private
router.put('/:id/restore', auth, async (req, res) => {
    try {
        let task = await Task.findById(req.params.id);

        if (!task) return res.status(404).json({ msg: 'Task not found' });

        task = await Task.findByIdAndUpdate(
            req.params.id,
            { $set: { status: 'todo', updatedAt: Date.now() } },
            { new: true }
        ).populate('createdBy', 'name').populate('assignedTo', 'name');

        await createActivity('updated', `restored task "${task.title}" from archive`, task._id, req.user.id);

        const io = req.app.get('io');
        io.emit('taskRestored', task);

        res.json(task);
    } catch (err) {
        console.error('Task restore error:', err);
        res.status(500).json({ msg: 'Server error' });
    }
});

// @route   DELETE api/tasks/:id
// @desc    Delete task permanently
// @access  Private
router.delete('/:id', auth, async (req, res) => {
    try {
        let task = await Task.findById(req.params.id);

        if (!task) return res.status(404).json({ msg: 'Task not found' });

        await createActivity('deleted', `deleted task "${task.title}"`, null, req.user.id);

        await Task.findByIdAndDelete(req.params.id);

        const io = req.app.get('io');
        io.emit('taskDeleted', req.params.id);

        res.json({ msg: 'Task removed' });
    } catch (err) {
        console.error('Task delete error:', err);
        res.status(500).json({ msg: 'Server error' });
    }
});

module.exports = router;
