class SettingsManager {
    constructor() {
        this.settings = {};
        this.currentSection = 'api';
        this.init();
    }

    init() {
        this.bindEvents();
        this.loadSettings();
        this.showSection('api');
    }

    bindEvents() {
        // Navigation
        document.querySelectorAll('.nav-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const section = e.target.dataset.section;
                this.showSection(section);
            });
        });

        // API key visibility toggle
        document.getElementById('toggle-api-key').addEventListener('click', () => {
            this.toggleApiKeyVisibility();
        });

        // Test API connection
        document.getElementById('test-api').addEventListener('click', () => {
            this.testApiConnection();
        });

        // Clear all data
        document.getElementById('clear-all-data').addEventListener('click', () => {
            this.clearAllData();
        });

        // Save settings
        document.getElementById('save-settings').addEventListener('click', () => {
            this.saveSettings();
        });

        // Reset settings
        document.getElementById('reset-settings').addEventListener('click', () => {
            this.resetSettings();
        });
    }

    showSection(sectionName) {
        // Update active nav button
        document.querySelectorAll('.nav-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelector(`[data-section="${sectionName}"]`).classList.add('active');

        // Show active section
        document.querySelectorAll('.settings-section').forEach(section => {
            section.classList.remove('active');
        });
        document.getElementById(`${sectionName}-section`).classList.add('active');

        this.currentSection = sectionName;
    }

    loadSettings() {
        chrome.storage.local.get([
            'apiKey',
            'apiModel',
            'theme',
            'fontSize',
            'compactMode',
            'animations',
            'studyReminders',
            'breakReminders',
            'reminderFrequency',
            'focusNotifications',
            'analytics',
            'localStorage',
            'clearOnExit',
            'autoDetectLanguage'
        ], (result) => {
            this.settings = result;
            this.populateForm();
        });
    }

    populateForm() {
        // API Settings
        document.getElementById('api-key').value = this.settings.apiKey || '';
        document.getElementById('api-model').value = this.settings.apiModel || 'comet';
        document.getElementById('auto-detect-language').checked = this.settings.autoDetectLanguage !== false;

        // Appearance
        document.getElementById('theme').value = this.settings.theme || 'light';
        document.getElementById('font-size').value = this.settings.fontSize || 'medium';
        document.getElementById('compact-mode').checked = this.settings.compactMode || false;
        document.getElementById('animations').checked = this.settings.animations !== false;

        // Notifications
        document.getElementById('study-reminders').checked = this.settings.studyReminders !== false;
        document.getElementById('break-reminders').checked = this.settings.breakReminders || false;
        document.getElementById('reminder-frequency').value = this.settings.reminderFrequency || '60';
        document.getElementById('focus-notifications').checked = this.settings.focusNotifications !== false;

        // Privacy
        document.getElementById('analytics').checked = this.settings.analytics !== false;
        document.getElementById('local-storage').checked = this.settings.localStorage !== false;
        document.getElementById('clear-on-exit').checked = this.settings.clearOnExit || false;
    }

    toggleApiKeyVisibility() {
        const apiKeyInput = document.getElementById('api-key');
        const toggleButton = document.getElementById('toggle-api-key');
        const icon = toggleButton.querySelector('.material-icons');

        if (apiKeyInput.type === 'password') {
            apiKeyInput.type = 'text';
            icon.textContent = 'visibility_off';
        } else {
            apiKeyInput.type = 'password';
            icon.textContent = 'visibility';
        }
    }

    async testApiConnection() {
        const apiKey = document.getElementById('api-key').value.trim();
        
        if (!apiKey) {
            this.showStatus('Please enter your API key first.', 'error');
            return;
        }

        this.showStatus('Testing API connection...', 'info');

        try {
            // Simple API test call
            const response = await fetch('https://api.perplexity.ai/chat/completions', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${apiKey}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    model: "sonar",
                    messages: [
                        {
                            role: "user",
                            content: "Hello, this is a test message."
                        }
                    ],
                    max_tokens: 10
                })
            });

            if (response.ok) {
                this.showStatus('API connection successful!', 'success');
            } else {
                throw new Error(`API returned status: ${response.status}`);
            }
        } catch (error) {
            this.showStatus(`API test failed: ${error.message}`, 'error');
        }
    }

    clearAllData() {
        if (confirm('Are you sure you want to clear all data? This action cannot be undone.')) {
            if (confirm('This will delete all your notes, flashcards, and study history. Continue?')) {
                chrome.storage.local.clear(() => {
                    // Reset to default settings
                    this.resetToDefaults();
                    this.showStatus('All data has been cleared.', 'success');
                    
                    // Reload settings form
                    setTimeout(() => {
                        this.loadSettings();
                    }, 1000);
                });
            }
        }
    }

    resetToDefaults() {
        const defaultSettings = {
            apiKey: '',
            apiModel: 'comet',
            theme: 'light',
            fontSize: 'medium',
            compactMode: false,
            animations: true,
            studyReminders: true,
            breakReminders: false,
            reminderFrequency: '60',
            focusNotifications: true,
            analytics: true,
            localStorage: true,
            clearOnExit: false,
            autoDetectLanguage: true
        };

        chrome.storage.local.set(defaultSettings);
        this.settings = defaultSettings;
    }

    saveSettings() {
        const settings = {
            apiKey: document.getElementById('api-key').value.trim(),
            apiModel: document.getElementById('api-model').value,
            theme: document.getElementById('theme').value,
            fontSize: document.getElementById('font-size').value,
            compactMode: document.getElementById('compact-mode').checked,
            animations: document.getElementById('animations').checked,
            studyReminders: document.getElementById('study-reminders').checked,
            breakReminders: document.getElementById('break-reminders').checked,
            reminderFrequency: document.getElementById('reminder-frequency').value,
            focusNotifications: document.getElementById('focus-notifications').checked,
            analytics: document.getElementById('analytics').checked,
            localStorage: document.getElementById('local-storage').checked,
            clearOnExit: document.getElementById('clear-on-exit').checked,
            autoDetectLanguage: document.getElementById('auto-detect-language').checked
        };

        chrome.storage.local.set(settings, () => {
            this.showStatus('Settings saved successfully!', 'success');
            this.settings = settings;
            
            // Apply theme immediately if changed
            if (this.settings.theme !== settings.theme) {
                this.applyTheme(settings.theme);
            }
        });
    }

    resetSettings() {
        if (confirm('Reset all settings to default values?')) {
            this.resetToDefaults();
            this.populateForm();
            this.showStatus('Settings reset to defaults.', 'success');
        }
    }

    applyTheme(theme) {
        // This would apply the theme to the extension UI
        // For now, we'll just store the preference
        console.log('Applying theme:', theme);
    }

    showStatus(message, type) {
        // Remove existing status messages
        const existingStatus = document.querySelector('.status-message');
        if (existingStatus) {
            existingStatus.remove();
        }

        const status = document.createElement('div');
        status.className = `status-message status-${type}`;
        status.textContent = message;

        // Insert after the current section's heading
        const currentSection = document.getElementById(`${this.currentSection}-section`);
        const heading = currentSection.querySelector('h2');
        heading.parentNode.insertBefore(status, heading.nextSibling);

        // Auto-remove after 5 seconds
        setTimeout(() => {
            if (status.parentNode) {
                status.remove();
            }
        }, 5000);
    }
}

// Initialize settings manager
let settingsManager;
document.addEventListener('DOMContentLoaded', () => {
    settingsManager = new SettingsManager();
});