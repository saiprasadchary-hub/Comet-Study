class PageAnalysis {
    constructor() {
        this.currentTab = null;
        this.pageContent = '';
        this.init();
    }

    async init() {
        await this.getCurrentTab();
        this.bindEvents();
        this.analyzePage();
    }

    async getCurrentTab() {
        const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
        this.currentTab = tabs[0];
        this.updatePageInfo();
    }

    updatePageInfo() {
        document.getElementById('page-title').textContent = this.currentTab.title || 'Unknown Title';
        document.getElementById('page-url').textContent = this.currentTab.url || 'Unknown URL';
    }

    bindEvents() {
        // Back button
        document.getElementById('back-to-chat').addEventListener('click', () => {
            window.location.href = 'sidebar.html';
        });

        // Analysis actions
        document.getElementById('summarize-page').addEventListener('click', () => {
            this.summarizePage();
        });

        document.getElementById('extract-keypoints').addEventListener('click', () => {
            this.extractKeyPoints();
        });

        document.getElementById('generate-quiz').addEventListener('click', () => {
            this.generateQuiz();
        });
    }

    async analyzePage() {
        try {
            // Get page content
            const response = await chrome.tabs.sendMessage(this.currentTab.id, { 
                action: 'getPageContent' 
            });

            if (response && response.content) {
                this.pageContent = response.content;
                this.performAnalysis();
            } else {
                this.showError('Could not extract page content');
            }
        } catch (error) {
            this.showError('Error analyzing page: ' + error.message);
        }
    }

    performAnalysis() {
        // Basic text analysis
        const wordCount = this.pageContent.split(/\s+/).length;
        const readingTime = Math.ceil(wordCount / 200); // 200 words per minute
        const contentScore = Math.min(100, Math.floor(wordCount / 10)); // Simple score based on content length

        // Update stats
        document.getElementById('word-count').textContent = wordCount.toLocaleString();
        document.getElementById('reading-time').textContent = `${readingTime} min`;
        document.getElementById('content-score').textContent = `${contentScore}%`;

        // Extract key topics (simple implementation)
        this.extractTopics();
    }

    extractTopics() {
        // Simple topic extraction from frequent words
        const words = this.pageContent.toLowerCase().split(/\s+/);
        const wordFreq = {};
        
        words.forEach(word => {
            if (word.length > 4 && !this.isCommonWord(word)) {
                wordFreq[word] = (wordFreq[word] || 0) + 1;
            }
        });

        const topics = Object.entries(wordFreq)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 8)
            .map(([word]) => word.charAt(0).toUpperCase() + word.slice(1));

        this.displayTopics(topics);
    }

    isCommonWord(word) {
        const commonWords = ['the', 'and', 'for', 'are', 'but', 'not', 'you', 'all', 'can', 'your', 'have', 'with', 'this', 'that', 'from'];
        return commonWords.includes(word);
    }

    displayTopics(topics) {
        const topicsList = document.getElementById('topics-list');
        topicsList.innerHTML = topics.map(topic => 
            `<div class="topic-tag">${topic}</div>`
        ).join('');
    }

    async summarizePage() {
        this.showLoading('Generating summary...');
        
        try {
            const summary = await this.callAI('summarize', this.pageContent);
            this.displayResults('Summary', summary);
        } catch (error) {
            this.showError('Failed to generate summary');
        }
    }

    async extractKeyPoints() {
        this.showLoading('Extracting key points...');
        
        try {
            const keyPoints = await this.callAI('keypoints', this.pageContent);
            this.displayResults('Key Points', keyPoints);
        } catch (error) {
            this.showError('Failed to extract key points');
        }
    }

    async generateQuiz() {
        this.showLoading('Creating quiz...');
        
        try {
            const quiz = await this.callAI('quiz', this.pageContent);
            this.displayResults('Quiz', quiz);
        } catch (error) {
            this.showError('Failed to generate quiz');
        }
    }

    async callAI(action, content) {
        return new Promise((resolve, reject) => {
            chrome.runtime.sendMessage({
                action: 'callCometAPI',
                type: action,
                text: content.substring(0, 3000) // Limit content length
            }, (response) => {
                if (response.error) {
                    reject(new Error(response.error));
                } else {
                    resolve(response.result);
                }
            });
        });
    }

    displayResults(title, content) {
        const resultsSection = document.getElementById('results-section');
        const resultsContent = document.getElementById('results-content');
        
        // Format content based on type
        let formattedContent = content;
        if (title === 'Key Points' || title === 'Summary') {
            const points = content.split('\n').filter(point => point.trim());
            formattedContent = points.map(point => `
                <div class="summary-point">
                    <span class="material-icons summary-bullet">circle</span>
                    <div class="summary-text">${this.escapeHtml(point)}</div>
                </div>
            `).join('');
        }

        resultsContent.innerHTML = `
            <h4>${title}</h4>
            <div class="results-text">${formattedContent}</div>
        `;
        
        resultsSection.style.display = 'block';
        resultsSection.scrollIntoView({ behavior: 'smooth' });
    }

    showLoading(message) {
        const resultsSection = document.getElementById('results-section');
        const resultsContent = document.getElementById('results-content');
        
        resultsContent.innerHTML = `
            <div class="loading-text">
                <span class="material-icons">hourglass_empty</span>
                <div>${message}</div>
            </div>
        `;
        
        resultsSection.style.display = 'block';
        resultsSection.scrollIntoView({ behavior: 'smooth' });
    }

    showError(message) {
        const resultsSection = document.getElementById('results-section');
        const resultsContent = document.getElementById('results-content');
        
        resultsContent.innerHTML = `
            <div style="color: #EA4335; text-align: center; padding: 20px;">
                <span class="material-icons">error</span>
                <div>${message}</div>
            </div>
        `;
        
        resultsSection.style.display = 'block';
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// Initialize analysis when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.pageAnalysis = new PageAnalysis();
});