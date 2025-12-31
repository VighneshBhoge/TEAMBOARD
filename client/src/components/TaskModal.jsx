import React, { useState, useEffect } from 'react';
import api from '../api';
import './TaskModal.css';

const TaskModal = ({ task, onClose, onSave, onDelete, users = [] }) => {
    const [formData, setFormData] = useState({
        title: '',
        description: '',
        priority: 'medium',
        labels: [],
        dueDate: '',
        assignedTo: ''
    });
    const [comments, setComments] = useState([]);
    const [newComment, setNewComment] = useState('');
    const [loading, setLoading] = useState(false);
    const [activeTab, setActiveTab] = useState('details');

    const labelOptions = [
        { value: 'bug', label: 'Bug', color: '#ef4444' },
        { value: 'feature', label: 'Feature', color: '#10b981' },
        { value: 'enhancement', label: 'Enhancement', color: '#6366f1' },
        { value: 'documentation', label: 'Docs', color: '#f59e0b' },
        { value: 'urgent', label: 'Urgent', color: '#ec4899' }
    ];

    useEffect(() => {
        if (task) {
            setFormData({
                title: task.title || '',
                description: task.description || '',
                priority: task.priority || 'medium',
                labels: task.labels || [],
                dueDate: task.dueDate ? new Date(task.dueDate).toISOString().split('T')[0] : '',
                assignedTo: task.assignedTo?._id || ''
            });
            fetchComments();
        }
    }, [task]);

    const fetchComments = async () => {
        if (!task?._id) return;
        try {
            const res = await api.get(`/comments/${task._id}`);
            setComments(res.data);
        } catch (err) {
            console.error('Failed to fetch comments', err);
        }
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const toggleLabel = (labelValue) => {
        setFormData(prev => ({
            ...prev,
            labels: prev.labels.includes(labelValue)
                ? prev.labels.filter(l => l !== labelValue)
                : [...prev.labels, labelValue]
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            await onSave(formData);
        } finally {
            setLoading(false);
        }
    };

    const handleAddComment = async (e) => {
        e.preventDefault();
        if (!newComment.trim()) return;

        try {
            const res = await api.post(`/comments/${task._id}`, { content: newComment });
            setComments(prev => [...prev, res.data]);
            setNewComment('');
        } catch (err) {
            console.error('Failed to add comment', err);
        }
    };

    const handleDeleteComment = async (commentId) => {
        try {
            await api.delete(`/comments/${commentId}`);
            setComments(prev => prev.filter(c => c._id !== commentId));
        } catch (err) {
            console.error('Failed to delete comment', err);
        }
    };

    const formatTime = (date) => {
        return new Date(date).toLocaleString();
    };

    const getInitials = (name) => {
        if (!name) return '?';
        return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    };

    const isOverdue = formData.dueDate && new Date(formData.dueDate) < new Date();

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="task-modal" onClick={(e) => e.stopPropagation()}>
                <div className="task-modal-header">
                    <div className="task-modal-tabs">
                        <button
                            className={`tab-btn ${activeTab === 'details' ? 'active' : ''}`}
                            onClick={() => setActiveTab('details')}
                        >
                            Details
                        </button>
                        <button
                            className={`tab-btn ${activeTab === 'comments' ? 'active' : ''}`}
                            onClick={() => setActiveTab('comments')}
                        >
                            Comments ({comments.length})
                        </button>
                    </div>
                    <button className="close-btn" onClick={onClose}>×</button>
                </div>

                {activeTab === 'details' ? (
                    <form onSubmit={handleSubmit} className="task-modal-body">
                        <div className="form-group">
                            <label className="form-label">Title</label>
                            <input
                                className="form-input"
                                name="title"
                                value={formData.title}
                                onChange={handleChange}
                                placeholder="Task title..."
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label className="form-label">Description</label>
                            <textarea
                                className="form-input"
                                name="description"
                                value={formData.description}
                                onChange={handleChange}
                                placeholder="Add more details..."
                                rows="4"
                            />
                        </div>

                        <div className="form-row">
                            <div className="form-group">
                                <label className="form-label">Priority</label>
                                <select
                                    className="form-input form-select"
                                    name="priority"
                                    value={formData.priority}
                                    onChange={handleChange}
                                >
                                    <option value="low">🟢 Low</option>
                                    <option value="medium">🟡 Medium</option>
                                    <option value="high">🔴 High</option>
                                </select>
                            </div>

                            <div className="form-group">
                                <label className="form-label">
                                    Due Date
                                    {isOverdue && <span className="overdue-badge">Overdue!</span>}
                                </label>
                                <input
                                    type="date"
                                    className={`form-input ${isOverdue ? 'overdue' : ''}`}
                                    name="dueDate"
                                    value={formData.dueDate}
                                    onChange={handleChange}
                                />
                            </div>
                        </div>

                        <div className="form-group">
                            <label className="form-label">Assign To</label>
                            <select
                                className="form-input form-select"
                                name="assignedTo"
                                value={formData.assignedTo}
                                onChange={handleChange}
                            >
                                <option value="">Unassigned</option>
                                {users.map(user => (
                                    <option key={user._id} value={user._id}>
                                        {user.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="form-group">
                            <label className="form-label">Labels</label>
                            <div className="labels-container">
                                {labelOptions.map(label => (
                                    <button
                                        key={label.value}
                                        type="button"
                                        className={`label-btn ${formData.labels.includes(label.value) ? 'active' : ''}`}
                                        style={{
                                            backgroundColor: formData.labels.includes(label.value) ? label.color : 'transparent',
                                            borderColor: label.color,
                                            color: formData.labels.includes(label.value) ? 'white' : label.color
                                        }}
                                        onClick={() => toggleLabel(label.value)}
                                    >
                                        {label.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="task-modal-footer">
                            {task && (
                                <button
                                    type="button"
                                    className="btn btn-danger"
                                    onClick={() => onDelete(task._id)}
                                >
                                    Delete
                                </button>
                            )}
                            <div className="footer-right">
                                <button type="button" className="btn btn-secondary" onClick={onClose}>
                                    Cancel
                                </button>
                                <button type="submit" className="btn" disabled={loading}>
                                    {loading ? 'Saving...' : 'Save'}
                                </button>
                            </div>
                        </div>
                    </form>
                ) : (
                    <div className="comments-section">
                        <div className="comments-list">
                            {comments.length === 0 ? (
                                <div className="comments-empty">
                                    <span className="comments-empty-icon">💬</span>
                                    <p>No comments yet. Start the discussion!</p>
                                </div>
                            ) : (
                                comments.map(comment => (
                                    <div key={comment._id} className="comment-item">
                                        <div className="comment-avatar">
                                            {getInitials(comment.author?.name)}
                                        </div>
                                        <div className="comment-content">
                                            <div className="comment-header">
                                                <span className="comment-author">{comment.author?.name}</span>
                                                <span className="comment-time">{formatTime(comment.createdAt)}</span>
                                            </div>
                                            <p className="comment-text">{comment.content}</p>
                                        </div>
                                        <button
                                            className="comment-delete"
                                            onClick={() => handleDeleteComment(comment._id)}
                                        >
                                            ×
                                        </button>
                                    </div>
                                ))
                            )}
                        </div>

                        <form className="comment-form" onSubmit={handleAddComment}>
                            <input
                                type="text"
                                className="comment-input"
                                placeholder="Write a comment..."
                                value={newComment}
                                onChange={(e) => setNewComment(e.target.value)}
                            />
                            <button type="submit" className="btn btn-small" disabled={!newComment.trim()}>
                                Send
                            </button>
                        </form>
                    </div>
                )}
            </div>
        </div>
    );
};

export default TaskModal;
