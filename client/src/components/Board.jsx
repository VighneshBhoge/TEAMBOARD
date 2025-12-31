import React, { useState, useEffect } from 'react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { io } from 'socket.io-client';
import api from '../api';
import Navbar from './Navbar';
import Chat from './Chat';
import ActivityFeed from './ActivityFeed';
import TaskModal from './TaskModal';
import { ToastContainer } from './Toast';
import { useAuth } from '../context/AuthContext';
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import {
    Search, Plus, Filter, MessageSquare,
    Calendar, CheckCircle2, Circle, Clock,
    MoreHorizontal, Layout as LayoutIcon
} from "lucide-react"
import { cn } from "@/lib/utils"
import './TaskModal.css';

const Board = () => {
    const { logout, user } = useAuth();
    const [tasks, setTasks] = useState([]);
    const [socket, setSocket] = useState(null);
    const [onlineUsers, setOnlineUsers] = useState({ count: 0, users: [] });
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingTask, setEditingTask] = useState(null);
    const [loading, setLoading] = useState(true);
    const [toasts, setToasts] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [filterPriority, setFilterPriority] = useState('all');
    const [isChatOpen, setIsChatOpen] = useState(false);
    const [isActivityOpen, setIsActivityOpen] = useState(false);
    const [users, setUsers] = useState([]);

    const addToast = (message, type = 'info') => {
        const id = Date.now();
        setToasts(prev => [...prev, { id, message, type }]);
    };

    const removeToast = (id) => {
        setToasts(prev => prev.filter(t => t.id !== id));
    };

    const formatTimeAgo = (date) => {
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

    const getInitials = (name) => {
        if (!name) return '?';
        return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    };

    const getPriorityColor = (priority) => {
        const colors = {
            high: '#ef4444',
            medium: '#f59e0b',
            low: '#10b981'
        };
        return colors[priority] || colors.medium;
    };

    const getLabelColor = (label) => {
        const colors = {
            bug: '#ef4444',
            feature: '#10b981',
            enhancement: '#6366f1',
            documentation: '#f59e0b',
            urgent: '#ec4899'
        };
        return colors[label] || '#6366f1';
    };

    useEffect(() => {
        if (socket && user) {
            const token = localStorage.getItem('token');
            if (token) {
                socket.emit('authenticate', token);
            }
        }
    }, [socket, user]);

    useEffect(() => {
        fetchTasks();
        fetchUsers();

        const newSocket = io('http://localhost:5000');
        setSocket(newSocket);

        newSocket.on('connect', () => {
            console.log('Connected to socket');
            const token = localStorage.getItem('token');
            if (token) {
                newSocket.emit('authenticate', token);
            }
        });

        newSocket.on('onlineUsers', (data) => {
            setOnlineUsers(data);
        });

        newSocket.on('taskCreated', (task) => {
            setTasks(prev => [...prev, task]);
        });

        newSocket.on('taskUpdated', (updatedTask) => {
            setTasks(prev => prev.map(t => t._id === updatedTask._id ? updatedTask : t));
        });

        newSocket.on('taskMoved', (updatedTask) => {
            setTasks(prev => {
                const filtered = prev.filter(t => t._id !== updatedTask._id);
                return [...filtered, updatedTask];
            });
        });

        newSocket.on('taskDeleted', (taskId) => {
            setTasks(prev => prev.filter(t => t._id !== taskId));
        });

        newSocket.on('taskRestored', (task) => {
            setTasks(prev => [...prev, task]);
        });

        return () => newSocket.close();
    }, []);

    const fetchTasks = async () => {
        try {
            setLoading(true);
            const res = await api.get('/tasks');
            setTasks(res.data);
        } catch (err) {
            console.error('Failed to fetch tasks', err);
            addToast('Failed to load tasks', 'error');
        } finally {
            setLoading(false);
        }
    };

    const fetchUsers = async () => {
        try {
            const res = await api.get('/users');
            setUsers(res.data);
        } catch (err) {
            console.error('Failed to fetch users', err);
        }
    };

    const onDragEnd = async (result) => {
        const { destination, source, draggableId } = result;

        if (!destination) return;

        if (
            destination.droppableId === source.droppableId &&
            destination.index === source.index
        ) {
            return;
        }

        const movedTask = tasks.find(t => t._id === draggableId);
        const startStatus = source.droppableId;
        const finishStatus = destination.droppableId;

        setTasks(prev => prev.map(t => t._id === draggableId ? { ...t, status: finishStatus, index: destination.index } : t));

        try {
            await api.put(`/tasks/${draggableId}`, {
                status: finishStatus,
                index: destination.index
            });

            if (startStatus !== finishStatus) {
                addToast(`Task moved to ${finishStatus === 'todo' ? 'To Do' : finishStatus === 'inprogress' ? 'In Progress' : 'Done'}`, 'success');
            }
        } catch (err) {
            addToast('Failed to move task', 'error');
            fetchTasks();
        }
    };

    const createTask = async (formData) => {
        try {
            await api.post('/tasks', {
                ...formData,
                status: 'todo',
                index: tasks.filter(t => t.status === 'todo').length
            });
            setIsModalOpen(false);
            addToast('Task created successfully!', 'success');
        } catch (err) {
            console.error(err);
            addToast('Failed to create task', 'error');
        }
    };

    const updateTask = async (formData) => {
        if (!editingTask) return;
        try {
            await api.put(`/tasks/${editingTask._id}`, formData);
            setEditingTask(null);
            addToast('Task updated successfully!', 'success');
        } catch (err) {
            console.error(err);
            addToast('Failed to update task', 'error');
        }
    };

    const archiveTask = async (id) => {
        try {
            await api.put(`/tasks/${id}`, { status: 'archived' });
            addToast('Task archived', 'info');
            setEditingTask(null);
        } catch (err) {
            console.error(err);
            addToast('Failed to archive task', 'error');
        }
    };

    const deleteTask = async (id) => {
        if (!window.confirm("Permanently delete this task?")) return;
        try {
            await api.delete(`/tasks/${id}`);
            addToast('Task deleted', 'info');
            setEditingTask(null);
        } catch (err) {
            console.error(err);
            addToast('Failed to delete task', 'error');
        }
    };

    // Filter tasks
    const filteredTasks = tasks.filter(task => {
        const matchesSearch = task.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
            (task.description && task.description.toLowerCase().includes(searchQuery.toLowerCase()));
        const matchesPriority = filterPriority === 'all' || task.priority === filterPriority;
        return matchesSearch && matchesPriority;
    });

    const columns = {
        todo: {
            title: 'To Do',
            icon: '📋',
            tasks: filteredTasks.filter(t => t.status === 'todo').sort((a, b) => a.index - b.index)
        },
        inprogress: {
            title: 'In Progress',
            icon: '🔄',
            tasks: filteredTasks.filter(t => t.status === 'inprogress').sort((a, b) => a.index - b.index)
        },
        done: {
            title: 'Done',
            icon: '✅',
            tasks: filteredTasks.filter(t => t.status === 'done').sort((a, b) => a.index - b.index)
        },
    };

    const isOverdue = (dueDate) => {
        if (!dueDate) return false;
        return new Date(dueDate) < new Date();
    };

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-screen bg-background p-4">
                <div className="relative h-12 w-12">
                    <div className="absolute inset-0 rounded-full border-4 border-primary/20"></div>
                    <div className="absolute inset-0 rounded-full border-4 border-primary border-t-transparent animate-spin"></div>
                </div>
                <p className="mt-4 text-muted-foreground font-medium animate-pulse">Loading board...</p>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-background flex flex-col font-sans selection:bg-primary/20">
            <ToastContainer toasts={toasts} removeToast={removeToast} />
            <Navbar
                user={user}
                logout={logout}
                onlineCount={onlineUsers.count}
                onToggleActivity={() => setIsActivityOpen(!isActivityOpen)}
            />

            <main className="flex-1 flex flex-col overflow-hidden max-w-[1600px] mx-auto w-full">
                <div className="px-4 py-8 sm:px-8 space-y-6">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h1 className="text-3xl font-extrabold tracking-tight">Product Workspace</h1>
                            <p className="text-muted-foreground text-sm">Review, track and update team tasks in real-time.</p>
                        </div>

                        <div className="flex items-center gap-2">
                            <div className="relative w-full sm:w-64">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                <Input
                                    placeholder="Search tasks..."
                                    className="pl-9 bg-secondary/50 border-none focus-visible:ring-1"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                />
                            </div>

                            <select
                                className="h-9 rounded-md border-none bg-secondary/50 px-3 text-sm font-medium focus:ring-1 focus:ring-primary"
                                value={filterPriority}
                                onChange={(e) => setFilterPriority(e.target.value)}
                            >
                                <option value="all">All</option>
                                <option value="high">High</option>
                                <option value="medium">Medium</option>
                                <option value="low">Low</option>
                            </select>

                            <Button onClick={() => setIsModalOpen(true)} className="gap-2 shadow-lg shadow-primary/20">
                                <Plus className="h-4 w-4" />
                                <span className="hidden sm:inline">Add Task</span>
                            </Button>
                        </div>
                    </div>

                    <DragDropContext onDragEnd={onDragEnd}>
                        <div className="flex gap-6 overflow-x-auto pb-6 -mx-4 px-4 sm:mx-0 sm:px-0">
                            {Object.entries(columns).map(([colId, column]) => (
                                <div key={colId} className="flex-shrink-0 w-[340px] flex flex-col gap-4">
                                    <div className="flex items-center justify-between px-2">
                                        <div className="flex items-center gap-2">
                                            <span className="text-xl">{column.icon}</span>
                                            <h2 className="font-bold text-sm uppercase tracking-wider text-muted-foreground">{column.title}</h2>
                                            <Badge variant="secondary" className="rounded-full px-2 py-0 text-[10px]">
                                                {column.tasks.length}
                                            </Badge>
                                        </div>
                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground">
                                            <MoreHorizontal className="h-4 w-4" />
                                        </Button>
                                    </div>

                                    <Droppable droppableId={colId}>
                                        {(provided, snapshot) => (
                                            <div
                                                className={cn(
                                                    "flex-1 min-h-[200px] rounded-xl p-2 transition-colors duration-200",
                                                    snapshot.isDraggingOver ? "bg-secondary/30" : "bg-transparent"
                                                )}
                                                ref={provided.innerRef}
                                                {...provided.droppableProps}
                                            >
                                                <div className="flex flex-col gap-3">
                                                    {column.tasks.length === 0 && (
                                                        <div className="flex flex-col items-center justify-center p-8 border-2 border-dashed border-border rounded-xl text-muted-foreground/50">
                                                            <div className="h-10 w-10 rounded-full bg-secondary/30 flex items-center justify-center mb-2">
                                                                <LayoutIcon className="h-5 w-5" />
                                                            </div>
                                                            <p className="text-xs font-medium">No tasks here</p>
                                                        </div>
                                                    )}
                                                    {column.tasks.map((task, index) => (
                                                        <Draggable key={task._id} draggableId={task._id} index={index}>
                                                            {(provided, snapshot) => (
                                                                <Card
                                                                    ref={provided.innerRef}
                                                                    {...provided.draggableProps}
                                                                    {...provided.dragHandleProps}
                                                                    onClick={() => setEditingTask(task)}
                                                                    className={cn(
                                                                        "group cursor-pointer hover:border-primary/50 transition-all active:scale-[0.98]",
                                                                        snapshot.isDragging ? "shadow-2xl ring-2 ring-primary border-primary/50" : "shadow-sm"
                                                                    )}
                                                                >
                                                                    <CardContent className="p-4 space-y-3">
                                                                        <div className="flex items-start justify-between gap-2">
                                                                            <h3 className="font-semibold text-sm leading-tight group-hover:text-primary transition-colors line-clamp-2">
                                                                                {task.title}
                                                                            </h3>
                                                                            <div
                                                                                className="h-2 w-2 rounded-full mt-1.5 shrink-0"
                                                                                style={{ backgroundColor: getPriorityColor(task.priority) }}
                                                                                title={task.priority}
                                                                            ></div>
                                                                        </div>

                                                                        {task.description && (
                                                                            <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                                                                                {task.description}
                                                                            </p>
                                                                        )}

                                                                        {task.labels && task.labels.length > 0 && (
                                                                            <div className="flex flex-wrap gap-1.5 pt-1">
                                                                                {task.labels.map(label => (
                                                                                    <Badge
                                                                                        key={label}
                                                                                        variant="outline"
                                                                                        className="text-[10px] uppercase font-bold px-1.5 py-0 border-none bg-blue-500/10 text-blue-400"
                                                                                        style={{
                                                                                            backgroundColor: `${getLabelColor(label)}15`,
                                                                                            color: getLabelColor(label)
                                                                                        }}
                                                                                    >
                                                                                        {label}
                                                                                    </Badge>
                                                                                ))}
                                                                            </div>
                                                                        )}

                                                                        <div className="flex items-center justify-between pt-2 border-t border-border/50 mt-2">
                                                                            <div className="flex items-center gap-2">
                                                                                <div className="h-6 w-6 rounded-full bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center text-[10px] font-bold text-white uppercase" title={task.createdBy?.name}>
                                                                                    {getInitials(task.createdBy?.name)}
                                                                                </div>
                                                                                {task.dueDate && (
                                                                                    <div className={cn(
                                                                                        "flex items-center gap-1 text-[10px] font-medium",
                                                                                        isOverdue(task.dueDate) ? "text-destructive" : "text-muted-foreground"
                                                                                    )}>
                                                                                        <Calendar className="h-3 w-3" />
                                                                                        {new Date(task.dueDate).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                                                                                    </div>
                                                                                )}
                                                                            </div>
                                                                            <div className="flex items-center gap-1 text-[10px] text-muted-foreground font-medium">
                                                                                <Clock className="h-3 w-3" />
                                                                                {formatTimeAgo(task.updatedAt || task.createdAt)}
                                                                            </div>
                                                                        </div>
                                                                    </CardContent>
                                                                </Card>
                                                            )}
                                                        </Draggable>
                                                    ))}
                                                    {provided.placeholder}
                                                </div>
                                            </div>
                                        )}
                                    </Droppable>
                                </div>
                            ))}
                        </div>
                    </DragDropContext>
                </div>
            </main>

            {/* Chat Floating Toggle */}
            <Button
                onClick={() => setIsChatOpen(!isChatOpen)}
                size="icon"
                className="fixed bottom-6 right-6 h-14 w-14 rounded-full shadow-2xl shadow-primary/40 z-[100] active:scale-95 transition-transform"
            >
                <MessageSquare className="h-6 w-6" />
            </Button>

            {/* Panels */}
            {isChatOpen && (
                <Chat socket={socket} user={user} onClose={() => setIsChatOpen(false)} />
            )}

            {isActivityOpen && (
                <ActivityFeed onClose={() => setIsActivityOpen(false)} />
            )}

            {/* Modals */}
            {isModalOpen && (
                <TaskModal
                    task={null}
                    users={users}
                    onClose={() => setIsModalOpen(false)}
                    onSave={createTask}
                    onDelete={() => { }}
                />
            )}

            {editingTask && (
                <TaskModal
                    task={editingTask}
                    users={users}
                    onClose={() => setEditingTask(null)}
                    onSave={updateTask}
                    onDelete={archiveTask}
                />
            )}
        </div>
    );
};

export default Board;
