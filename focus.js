class FocusMode {
    constructor() {
        this.timer = null;
        this.timeLeft = 25 * 60; // 25 minutes in seconds
        this.totalTime = 25 * 60;
        this.isRunning = false;
        this.isBreak = false;
        this.sessionsCompleted = 0;
        this.totalFocusTime = 0;
        
        this.init();
    }

    init() {
        this.bindEvents();
        this.loadStats();
        this.updateDisplay();
    }

    bindEvents() {
        // Timer controls
        document.getElementById('start-btn').addEventListener('click', () => this.startTimer());
        document.getElementById('pause-btn').addEventListener('click', () => this.pauseTimer());
        document.getElementById('reset-btn').addEventListener('click', () => this.resetTimer());
        
        // Settings
        document.getElementById('focus-duration').addEventListener('change', (e) => {
            if (!this.isRunning) {
                this.totalTime = parseInt(e.target.value) * 60;
                this.timeLeft = this.totalTime;
                this.updateDisplay();
            }
        });

        document.getElementById('break-duration').addEventListener('change', (e) => {
            // Store break duration for later use
            this.breakDuration = parseInt(e.target.value) * 60;
        });

        // Navigation
        document.getElementById('back-to-chat').addEventListener('click', () => {
            window.location.href = 'sidebar.html';
        });
    }

    startTimer() {
        if (!this.isRunning) {
            this.isRunning = true;
            this.timer = setInterval(() => this.tick(), 1000);
            this.updateButtonStates();
            this.updateTimerState('active');
        }
    }

    pauseTimer() {
        if (this.isRunning) {
            this.isRunning = false;
            clearInterval(this.timer);
            this.updateButtonStates();
            this.updateTimerState('paused');
        }
    }

    resetTimer() {
        this.isRunning = false;
        clearInterval(this.timer);
        this.timeLeft = this.totalTime;
        this.isBreak = false;
        this.updateDisplay();
        this.updateButtonStates();
        this.updateTimerState('reset');
    }

    tick() {
        this.timeLeft--;
        this.updateDisplay();

        if (this.timeLeft <= 0) {
            this.completeSession();
        }
    }

    completeSession() {
        this.isRunning = false;
        clearInterval(this.timer);

        if (!this.isBreak) {
            // Focus session completed
            this.sessionsCompleted++;
            this.totalFocusTime += this.totalTime;
            this.updateStats();
            this.saveStats();
            
            // Show completion message
            this.showNotification('Focus session completed! Take a break.');
            this.updateTimerState('break');
            
            // Start break automatically
            this.startBreak();
        } else {
            // Break completed
            this.showNotification('Break time over! Ready for another focus session?');
            this.resetTimer();
        }
    }

    startBreak() {
        this.isBreak = true;
        const breakDuration = parseInt(document.getElementById('break-duration').value) * 60;
        this.totalTime = breakDuration;
        this.timeLeft = breakDuration;
        this.updateDisplay();
        this.startTimer();
    }

    updateDisplay() {
        const minutes = Math.floor(this.timeLeft / 60);
        const seconds = this.timeLeft % 60;
        
        document.getElementById('timer-display').textContent = 
            `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        
        // Update label
        const label = this.isBreak ? 'Break Time' : 'Focus Time';
        document.getElementById('timer-label').textContent = label;
    }

    updateButtonStates() {
        const startBtn = document.getElementById('start-btn');
        const pauseBtn = document.getElementById('pause-btn');
        const resetBtn = document.getElementById('reset-btn');

        startBtn.disabled = this.isRunning;
        pauseBtn.disabled = !this.isRunning;

        if (this.isRunning) {
            startBtn.innerHTML = '<span class="material-icons"></span>Running...';
        } else {
            startBtn.innerHTML = '<span class="material-icons"></span>Start';
        }
    }

    updateTimerState(state) {
        const timerCircle = document.querySelector('.timer-circle');
        timerCircle.className = 'timer-circle';
        
        if (state === 'active') {
            timerCircle.classList.add('timer-active');
        } else if (state === 'paused') {
            timerCircle.classList.add('timer-paused');
        } else if (state === 'break') {
            timerCircle.classList.add('timer-break');
        }
    }

    updateStats() {
        document.getElementById('sessions-completed').textContent = this.sessionsCompleted;
        
        const totalMinutes = Math.floor(this.totalFocusTime / 60);
        document.getElementById('total-focus-time').textContent = `${totalMinutes}m`;
    }

    showNotification(message) {
        // Simple notification for sidebar
        console.log('Focus Mode:', message);
        
        // You can add a toast notification here if needed
        const notification = document.createElement('div');
        notification.style.cssText = `
            position: fixed;
            top: 10px;
            left: 50%;
            transform: translateX(-50%);
            background: var(--md-sys-color-primary);
            color: white;
            padding: 8px 16px;
            border-radius: 20px;
            font-size: 12px;
            z-index: 1000;
        `;
        notification.textContent = message;
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.remove();
        }, 3000);
    }

    loadStats() {
        chrome.storage.local.get(['focusStats'], (result) => {
            if (result.focusStats) {
                this.sessionsCompleted = result.focusStats.sessionsCompleted || 0;
                this.totalFocusTime = result.focusStats.totalFocusTime || 0;
                this.updateStats();
            }
        });
    }

    saveStats() {
        const stats = {
            sessionsCompleted: this.sessionsCompleted,
            totalFocusTime: this.totalFocusTime,
            lastUpdated: new Date().toISOString()
        };

        chrome.storage.local.set({ focusStats: stats });
    }
}

// Initialize focus mode when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.focusMode = new FocusMode();
});