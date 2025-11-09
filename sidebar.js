class CometStudySidebar {
    constructor() {
        this.conversationHistory = [];
        this.isLoading = false;
        this.init();
    }

    init() {
        this.bindEvents();
        this.loadConversationHistory();
        this.setupInputAutoResize();
        this.setupScrollBehavior();
    }

    bindEvents() {
        // Add to bindEvents() method in sidebar.js
        document.getElementById('open-analysis').addEventListener('click', () => {
            this.openAnalysis();
        });

        // Send message
        document.getElementById('sendButton').addEventListener('click', () => this.sendMessage());
        document.getElementById('messageInput').addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.sendMessage();
            }
        });

        // New chat
        document.getElementById('new-chat').addEventListener('click', () => this.startNewChat());

        // Settings
        document.getElementById('settings-btn').addEventListener('click', () => this.openSettings());

        // Quick prompts
        document.querySelectorAll('.prompt-card').forEach(card => {
            card.addEventListener('click', () => {
                const prompt = card.dataset.prompt;
                this.setInputText(prompt);
            });
        });

        // Quick actions
        document.querySelectorAll('.quick-action-button').forEach(button => {
            button.addEventListener('click', () => {
                const action = button.dataset.action;
                this.handleQuickAction(action);
            });
        });

        // Navigation buttons
        document.getElementById('open-dashboard').addEventListener('click', () => {
            this.openDashboard();
        });

        document.getElementById('open-focus').addEventListener('click', () => {
            this.openFocusMode();
        });
    }

    // Add method to sidebar.js - CORRECTED VERSION
    openAnalysis() {
        window.location.href = 'analysis.html';
    }

    setupInputAutoResize() {
        const textarea = document.getElementById('messageInput');
        textarea.addEventListener('input', function() {
            this.style.height = 'auto';
            this.style.height = Math.min(this.scrollHeight, 120) + 'px';
        });
    }

    setupScrollBehavior() {
        const container = document.getElementById('messagesContainer');
        container.style.scrollBehavior = 'smooth';
    }

    scrollToBottom() {
        const container = document.getElementById('messagesContainer');
        container.scrollTop = container.scrollHeight;
    }

    setInputText(text) {
        const input = document.getElementById('messageInput');
        input.value = text;
        input.focus();
        input.style.height = 'auto';
        input.style.height = Math.min(input.scrollHeight, 120) + 'px';
    }

    async sendMessage() {
        const input = document.getElementById('messageInput');
        const message = input.value.trim();
        
        console.log('Sending message:', message); // Debug log
        
        if (!message || this.isLoading) {
            console.log('Message empty or loading'); // Debug log
            return;
        }

        // Clear input immediately
        input.value = '';
        input.style.height = 'auto';

        // Add user message to UI immediately
        this.addMessage('user', message);
        
        // Show typing indicator
        this.showTypingIndicator();

        try {
            console.log('Getting AI response...'); // Debug log
            const response = await this.getAIResponse(message);
            console.log('AI response received:', response); // Debug log
            
            this.removeTypingIndicator();
            this.addMessage('ai', response);
            
            // Save to history after successful response
            this.saveToHistory('user', message);
            this.saveToHistory('ai', response);
            
        } catch (error) {
            console.error('Error in sendMessage:', error); // Debug log
            this.removeTypingIndicator();
            this.addMessage('ai', 'Sorry, I encountered an error. Please check your API key in settings and try again.');
        }
    }

    async getAIResponse(message) {
        return new Promise((resolve, reject) => {
            // Prepare history for API (only include assistant and user messages)
            const apiHistory = this.conversationHistory
                .filter(msg => msg.role === 'user' || msg.role === 'assistant')
                .map(msg => ({
                    role: msg.role,
                    content: msg.content
                }));

            console.log('Sending to background:', { message, history: apiHistory }); // Debug log

            chrome.runtime.sendMessage({
                action: 'callCometAPI',
                type: 'tutor',
                message: message,
                history: apiHistory
            }, (response) => {
                if (chrome.runtime.lastError) {
                    console.error('Runtime error:', chrome.runtime.lastError); // Debug log
                    reject(new Error(chrome.runtime.lastError.message));
                } else if (response && response.error) {
                    console.error('API error:', response.error); // Debug log
                    reject(new Error(response.error));
                } else if (response && response.result) {
                    console.log('API success:', response.result); // Debug log
                    // Add to conversation history
                    this.conversationHistory.push(
                        { role: 'user', content: message },
                        { role: 'assistant', content: response.result }
                    );
                    resolve(response.result);
                } else {
                    console.error('Unexpected response:', response); // Debug log
                    reject(new Error('Unexpected response from API'));
                }
            });
        });
    }

    addMessage(role, content) {
        const container = document.getElementById('messagesContainer');
        
        console.log('Adding message:', role, content); // Debug log
        
        // Remove welcome message if it's the first user message
        if (role === 'user' && this.conversationHistory.length === 0) {
            const welcomeMessage = container.querySelector('.welcome-message');
            if (welcomeMessage) {
                console.log('Removing welcome message'); // Debug log
                welcomeMessage.remove();
            }
        }

        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${role}-message`;
        
        // Format the message content with proper line breaks
        const formattedContent = this.formatMessageContent(content);
        
        messageDiv.innerHTML = `
            <div class="message-content">
                <div class="message-text">${formattedContent}</div>
                <div class="message-actions">
                    <button class="action-button" onclick="cometStudy.copyText(this)">
                        <span class="material-icons">📑</span>
                    </button>
                    <button class="action-button" onclick="cometStudy.regenerateResponse()">
                        <span class="material-icons">🔃</span>
                    </button>
                </div>
            </div>
        `;

        container.appendChild(messageDiv);
        this.scrollToBottom();
        
        console.log('Message added to DOM'); // Debug log
    }

    // Add this new method to format message content
    formatMessageContent(content) {
        // Convert line breaks to <br> tags and escape HTML
        const escapedContent = this.escapeHtml(content);
        return escapedContent.replace(/\n/g, '<br>');
    }

    showTypingIndicator() {
        this.isLoading = true;
        const container = document.getElementById('messagesContainer');
        
        const typingDiv = document.createElement('div');
        typingDiv.className = 'message ai-message typing-indicator';
        typingDiv.id = 'typing-indicator';
        typingDiv.innerHTML = `
            <div class="message-content">
                <div class="typing-indicator">
                    <span>Comet Study is thinking</span>
                    <div class="typing-dots">
                        <div class="typing-dot"></div>
                        <div class="typing-dot"></div>
                        <div class="typing-dot"></div>
                    </div>
                </div>
            </div>
        `;
        
        container.appendChild(typingDiv);
        this.scrollToBottom();
    }

    removeTypingIndicator() {
        this.isLoading = false;
        const typingIndicator = document.getElementById('typing-indicator');
        if (typingIndicator) {
            typingIndicator.remove();
        }
    }

    handleQuickAction(action) {
        const input = document.getElementById('messageInput');
        const currentText = input.value.trim();
        
        let prompt = '';
        switch (action) {
            case 'explain':
                prompt = currentText ? `Explain this in simple terms: ${currentText}` : 'Can you explain a concept to me?';
                break;
            case 'summarize':
                prompt = currentText ? `Summarize this concisely: ${currentText}` : 'What would you like me to summarize?';
                break;
            case 'quiz':
                prompt = currentText ? `Create a quiz about: ${currentText}` : 'Create a quiz for me to practice';
                break;
        }
        
        if (prompt) {
            this.setInputText(prompt);
        }
    }

    startNewChat() {
        this.conversationHistory = [];
        const container = document.getElementById('messagesContainer');
        container.innerHTML = `
            <div class="welcome-message">
                <div class="welcome-icon">
                    <img src="https://play-lh.googleusercontent.com/BlNHkzKeSb6wdZGKOHs6AUlnc5D3B9eRWdv31cw8vhaQtRlDC9Oyr5D9vh1_qntBlRIIa-jryhKXvt-f5N7M9x4=w240-h480-rw" 
                         alt="Comet Study" 
                         class="welcome-comet-image">
                </div>
                <h2 class="welcome-title">How can I help you learn today?</h2>
                <p class="welcome-description">I'm here to help explain concepts, create study materials, and answer your questions.</p>
                
                <div class="quick-prompts">
                    <div class="prompt-card" data-prompt="Explain machine learning basics">
                        <span class="material-icons prompt-icon"></span>
                        <span class="prompt-text">Explain machine learning basics</span>
                    </div>
                    <div class="prompt-card" data-prompt="Create a study plan for calculus">
                        <span class="material-icons prompt-icon"></span>
                        <span class="prompt-text">Create a study plan</span>
                    </div>
                    <div class="prompt-card" data-prompt="Summarize this article">
                        <span class="material-icons prompt-icon"></span>
                        <span class="prompt-text">Summarize content</span>
                    </div>
                </div>
            </div>
        `;

        // Re-bind prompt events
        document.querySelectorAll('.prompt-card').forEach(card => {
            card.addEventListener('click', () => {
                const prompt = card.dataset.prompt;
                this.setInputText(prompt);
            });
        });

        this.saveConversationHistory();
    }

    copyText(button) {
        const messageContent = button.closest('.message-content');
        const messageText = messageContent.querySelector('.message-text').textContent;
        
        navigator.clipboard.writeText(messageText).then(() => {
            const icon = button.querySelector('.material-icons');
            const originalText = icon.textContent;
            
            icon.textContent = 'check';
            button.style.background = 'var(--md-sys-color-primary)';
            button.style.color = 'white';
            
            setTimeout(() => {
                icon.textContent = originalText;
                button.style.background = '';
                button.style.color = '';
            }, 2000);
        });
    }

    regenerateResponse() {
        if (this.conversationHistory.length > 1) {
            const lastUserMessage = this.conversationHistory[this.conversationHistory.length - 2];
            if (lastUserMessage.role === 'user') {
                // Remove the last response and resend
                this.conversationHistory.pop();
                const messages = document.querySelectorAll('.message');
                if (messages.length >= 2) {
                    messages[messages.length - 1].remove();
                    messages[messages.length - 2].remove();
                }
                
                this.setInputText(lastUserMessage.content);
                this.sendMessage();
            }
        }
    }

    openSettings() {
        chrome.runtime.openOptionsPage();
    }

    openDashboard() {
        window.location.href = 'dashboard.html';
    }

    openFocusMode() {
        window.location.href = 'focus.html';
    }

    loadConversationHistory() {
        chrome.storage.local.get(['currentConversation'], (result) => {
            if (result.currentConversation && result.currentConversation.length > 0) {
                this.conversationHistory = result.currentConversation;
                
                const container = document.getElementById('messagesContainer');
                container.innerHTML = '';
                
                result.currentConversation.forEach(msg => {
                    this.addMessage(msg.role, msg.content);
                });
            }
        });
    }

    saveToHistory(role, content) {
        this.conversationHistory.push({ role, content });
        this.saveConversationHistory();
    }

    saveConversationHistory() {
        chrome.storage.local.set({ currentConversation: this.conversationHistory });
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// Initialize the sidebar when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.cometStudy = new CometStudySidebar();
    console.log('Comet Study Sidebar initialized'); // Debug log
});

// Handle page visibility changes
document.addEventListener('visibilitychange', () => {
    if (!document.hidden && window.cometStudy) {
        window.cometStudy.loadConversationHistory();
    }
});