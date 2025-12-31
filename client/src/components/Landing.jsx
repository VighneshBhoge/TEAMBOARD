import React from 'react';
import { Link } from 'react-router-dom';

const Landing = () => {
    return (
        <div className="landing-page">
            <nav className="landing-nav">
                <div className="landing-logo">TeamBoard</div>
                <div className="landing-nav-buttons">
                    <Link to="/login" className="btn btn-ghost">Login</Link>
                    <Link to="/register" className="btn btn-small">Get Started</Link>
                </div>
            </nav>

            <main className="landing-hero">
                <div className="landing-badge">
                    <span></span>
                    Real-time Collaboration
                </div>

                <h1 className="landing-title">
                    Organize your work,<br />
                    <span className="gradient-text">together in real-time</span>
                </h1>

                <p className="landing-subtitle">
                    A simple, elegant task board for teams who want to stay organized.
                    Create, drag, and manage tasks with instant updates across all devices.
                </p>

                <div className="landing-cta">
                    <Link to="/register" className="btn">
                        Start for Free →
                    </Link>
                    <Link to="/login" className="btn btn-secondary">
                        Sign In
                    </Link>
                </div>

                <div className="landing-features">
                    <div className="feature-card">
                        <div className="feature-icon">⚡</div>
                        <h3>Real-time Updates</h3>
                        <p>See changes instantly. When your team moves a task, everyone sees it immediately.</p>
                    </div>

                    <div className="feature-card">
                        <div className="feature-icon">🎯</div>
                        <h3>Drag & Drop</h3>
                        <p>Intuitive interface. Simply drag tasks between columns to update their status.</p>
                    </div>

                    <div className="feature-card">
                        <div className="feature-icon">👥</div>
                        <h3>Team Collaboration</h3>
                        <p>Work together seamlessly. See who's online and collaborate in real-time.</p>
                    </div>
                </div>
            </main>
        </div>
    );
};

export default Landing;
