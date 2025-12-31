import React, { useState, useEffect } from 'react';
import api from '../api';
import './ActivityFeed.css';

const ActivityFeed = ({ onClose }) => {
    const [activities, setActivities] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchActivities();
    }, []);

    const fetchActivities = async () => {
        try {
            const res = await api.get('/activities');
            setActivities(res.data);
        } catch (err) {
            console.error('Failed to fetch activities', err);
        } finally {
            setLoading(false);
        }
    };

    const formatTime = (date) => {
        const now = new Date();
        const past = new Date(date);
        const diffMs = now - past;
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMs / 3600000);
        const diffDays = Math.floor(diffMs / 86400000);

        if (diffMins < 1) return 'just now';
        if (diffMins < 60) return `${diffMins}m ago`;
        if (diffHours < 24) return `${diffHours}h ago`;
        return `${diffDays}d ago`;
    };

    const getActionIcon = (action) => {
        const icons = {
            created: '✨',
            updated: '✏️',
            moved: '🔄',
            deleted: '🗑️',
            commented: '💬',
            archived: '📦'
        };
        return icons[action] || '📝';
    };

    const getInitials = (name) => {
        if (!name) return '?';
        return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    };

    return (
        <div className="activity-panel">
            <div className="activity-header">
                <div className="activity-title">
                    <span className="activity-icon">📊</span>
                    Activity Feed
                </div>
                <button className="activity-close" onClick={onClose}>×</button>
            </div>

            <div className="activity-list">
                {loading ? (
                    <div className="activity-loading">Loading activities...</div>
                ) : activities.length === 0 ? (
                    <div className="activity-empty">
                        <div className="activity-empty-icon">📭</div>
                        <p>No recent activity</p>
                    </div>
                ) : (
                    activities.map((activity) => (
                        <div key={activity._id} className="activity-item">
                            <div className="activity-avatar">
                                {getInitials(activity.user?.name)}
                            </div>
                            <div className="activity-content">
                                <div className="activity-text">
                                    <span className="activity-user">{activity.user?.name || 'Someone'}</span>
                                    {' '}
                                    <span className="activity-action">{activity.description}</span>
                                </div>
                                <div className="activity-time">
                                    <span className="activity-action-icon">{getActionIcon(activity.action)}</span>
                                    {formatTime(activity.createdAt)}
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
};

export default ActivityFeed;
