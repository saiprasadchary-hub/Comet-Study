class Dashboard {
    constructor() {
        this.stats = {
            sessions: 0,
            questions: 0,
            focusTime: 0,
            progress: 0
        };
        this.activities = [];
        this.topics = [];
        this.chart = null;
        
        this.init();
    }

    init() {
        this.bindEvents();
        this.loadDashboardData();
        this.initializeChart();
        this.updateStats();
        this.renderActivities();
        this.renderTopics();
    }

    bindEvents() {
        // Back button
        document.getElementById('back-button').addEventListener('click', () => {
            this.goBack();
        });

        // Settings button
        document.getElementById('settings-btn').addEventListener('click', () => {
            this.openSettings();
        });

        // Quick actions
        document.getElementById('new-study-session').addEventListener('click', () => {
            this.startNewStudySession();
        });

        document.getElementById('view-flashcards').addEventListener('click', () => {
            this.viewFlashcards();
        });

        document.getElementById('practice-quiz').addEventListener('click', () => {
            this.startPracticeQuiz();
        });

        document.getElementById('analysis-report').addEventListener('click', () => {
            this.viewAnalysisReport();
        });

        // Time range filter
        document.getElementById('time-range').addEventListener('change', (e) => {
            this.updateChart(e.target.value);
        });

        // View all activities
        document.querySelector('.view-all-button').addEventListener('click', () => {
            this.viewAllActivities();
        });
    }

    goBack() {
        window.location.href = 'sidebar.html';
    }

    openSettings() {
        chrome.runtime.openOptionsPage();
    }

    loadDashboardData() {
        // Load data from Chrome storage
        chrome.storage.local.get([
            'studySessions',
            'questionsAsked',
            'focusTime',
            'studyProgress',
            'recentActivities',
            'studyTopics'
        ], (result) => {
            this.stats = {
                sessions: result.studySessions || 0,
                questions: result.questionsAsked || 0,
                focusTime: result.focusTime || 0,
                progress: result.studyProgress || 0
            };

            this.activities = result.recentActivities || this.getDefaultActivities();
            this.topics = result.studyTopics || this.getDefaultTopics();

            this.updateStats();
            this.renderActivities();
            this.renderTopics();
        });
    }

    getDefaultActivities() {
        return [
            {
                icon: 'school',
                title: 'Started Machine Learning Session',
                time: '2 hours ago',
                type: 'session_start'
            },
            {
                icon: 'help',
                title: 'Asked about neural networks',
                time: '4 hours ago',
                type: 'question'
            },
            {
                icon: 'quiz',
                title: 'Completed Calculus Quiz',
                time: '1 day ago',
                type: 'quiz'
            },
            {
                icon: 'insights',
                title: 'Reached 75% in Physics',
                time: '2 days ago',
                type: 'progress'
            }
        ];
    }

    getDefaultTopics() {
        return [
            { name: 'Machine Learning', progress: 75, icon: 'psychology' },
            { name: 'Calculus', progress: 60, icon: 'functions' },
            { name: 'Physics', progress: 45, icon: 'science' },
            { name: 'Programming', progress: 85, icon: 'code' }
        ];
    }

    updateStats() {
        document.getElementById('sessions-count').textContent = this.stats.sessions;
        document.getElementById('questions-count').textContent = this.stats.questions;
        document.getElementById('focus-time').textContent = this.formatFocusTime(this.stats.focusTime);
        document.getElementById('progress-percent').textContent = `${this.stats.progress}%`;
    }

    formatFocusTime(minutes) {
        const hours = Math.floor(minutes / 60);
        const mins = minutes % 60;
        return `${hours}h ${mins}m`;
    }

    renderActivities() {
        const container = document.getElementById('activity-list');
        
        if (this.activities.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <span class="material-icons">notifications</span>
                    <p>No recent activity</p>
                </div>
            `;
            return;
        }

        container.innerHTML = this.activities.map(activity => `
            <div class="activity-item">
                <div class="activity-icon">
                    <span class="material-icons">${activity.icon}</span>
                </div>
                <div class="activity-content">
                    <div class="activity-title">${activity.title}</div>
                    <div class="activity-time">${activity.time}</div>
                </div>
            </div>
        `).join('');
    }

    renderTopics() {
        const container = document.getElementById('topics-list');
        
        if (this.topics.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <span class="material-icons">folder</span>
                    <p>No study topics yet</p>
                </div>
            `;
            return;
        }

        container.innerHTML = this.topics.map(topic => `
            <div class="topic-item">
                <div class="topic-info">
                    <div class="topic-icon">
                        <span class="material-icons">${topic.icon}</span>
                    </div>
                    <div class="topic-name">${topic.name}</div>
                </div>
                <div class="topic-progress">
                    <div class="progress-bar">
                        <div class="progress-fill" style="width: ${topic.progress}%"></div>
                    </div>
                    <span>${topic.progress}%</span>
                </div>
            </div>
        `).join('');
    }

    initializeChart() {
        const ctx = document.getElementById('progress-chart').getContext('2d');
        
        // Sample data for the chart
        const data = {
            labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
            datasets: [{
                label: 'Study Time (minutes)',
                data: [45, 60, 75, 50, 90, 65, 80],
                backgroundColor: 'rgba(99, 102, 241, 0.1)',
                borderColor: 'rgba(99, 102, 241, 1)',
                borderWidth: 2,
                fill: true,
                tension: 0.4
            }]
        };

        const config = {
            type: 'line',
            data: data,
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        mode: 'index',
                        intersect: false,
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        grid: {
                            color: 'rgba(0, 0, 0, 0.1)'
                        },
                        ticks: {
                            callback: function(value) {
                                return value + 'm';
                            }
                        }
                    },
                    x: {
                        grid: {
                            display: false
                        }
                    }
                },
                interaction: {
                    mode: 'nearest',
                    axis: 'x',
                    intersect: false
                }
            }
        };

        this.chart = new Chart(ctx, config);
    }

    updateChart(timeRange) {
        // In a real app, this would fetch new data based on the time range
        console.log('Updating chart for time range:', timeRange);
        
        // Simulate data update
        const newData = this.generateChartData(timeRange);
        this.chart.data.datasets[0].data = newData;
        this.chart.update();
    }

    generateChartData(timeRange) {
        // Generate sample data based on time range
        const baseData = {
            '7d': [45, 60, 75, 50, 90, 65, 80],
            '30d': [45, 52, 48, 60, 55, 58, 62, 65, 70, 68, 72, 75, 78, 80, 82, 85, 83, 87, 90, 88, 85, 82, 80, 78, 75, 72, 70, 68, 65, 62],
            '90d': Array.from({length: 90}, () => Math.floor(Math.random() * 100) + 20)
        };
        
        return baseData[timeRange] || baseData['7d'];
    }

    startNewStudySession() {
        // Navigate to chat interface for new session
        window.location.href = 'sidebar.html';
    }

    viewFlashcards() {
        // Navigate to flashcards interface
        alert('Flashcards feature coming soon!');
    }

    startPracticeQuiz() {
        // Navigate to quiz interface
        alert('Quiz feature coming soon!');
    }

    viewAnalysisReport() {
        // Navigate to analysis report
        window.location.href = 'analysis.html';
    }

    viewAllActivities() {
        // Show all activities in a modal or separate page
        alert('Showing all activities...');
    }

    saveDashboardData() {
        chrome.storage.local.set({
            studySessions: this.stats.sessions,
            questionsAsked: this.stats.questions,
            focusTime: this.stats.focusTime,
            studyProgress: this.stats.progress,
            recentActivities: this.activities,
            studyTopics: this.topics
        });
    }
}

// Initialize dashboard when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.dashboard = new Dashboard();
});

// Handle page visibility changes to refresh data
document.addEventListener('visibilitychange', () => {
    if (!document.hidden && window.dashboard) {
        window.dashboard.loadDashboardData();
    }
});