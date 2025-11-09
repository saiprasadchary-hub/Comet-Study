// Content script for Comet LearnMate
let highlightPopup = null;
let isHighlightToolsActive = false;

// Initialize when content script loads
chrome.storage.local.get(['highlightToolsActive'], function(result) {
    isHighlightToolsActive = result.highlightToolsActive || false;
    if (isHighlightToolsActive) {
        enableHighlightTools();
    }
});
// Add to content.js
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'getPageContent') {
        const pageContent = {
            title: document.title,
            text: getPageText(),
            url: window.location.href
        };
        sendResponse(pageContent);
    }
});

function getPageText() {
    const elements = document.querySelectorAll('p, h1, h2, h3, h4, h5, h6, li, article, section');
    return Array.from(elements).map(el => el.textContent).join('\n');
}
// Listen for messages from popup or background
chrome.runtime.onMessage.addListener(function(request, sender, sendResponse) {
    switch (request.action) {
        case 'toggleHighlightTools':
            isHighlightToolsActive = request.active;
            if (isHighlightToolsActive) {
                enableHighlightTools();
            } else {
                disableHighlightTools();
            }
            sendResponse({success: true});
            break;
            
        case 'summarizePage':
            summarizePageContent();
            sendResponse({success: true});
            break;
            
        case 'createFlashcards':
            createFlashcardsFromPage();
            sendResponse({success: true});
            break;
    }
});

function enableHighlightTools() {
    document.addEventListener('mouseup', handleTextSelection);
    document.addEventListener('mousedown', handleMouseDown);
}

function disableHighlightTools() {
    document.removeEventListener('mouseup', handleTextSelection);
    document.removeEventListener('mousedown', handleMouseDown);
    removeHighlightPopup();
}

function handleMouseDown(e) {
    // Remove popup if clicking outside
    if (highlightPopup && !highlightPopup.contains(e.target)) {
        removeHighlightPopup();
    }
}

function handleTextSelection() {
    const selection = window.getSelection();
    const selectedText = selection.toString().trim();
    
    if (selectedText.length > 0) {
        showHighlightPopup(selection);
    } else {
        removeHighlightPopup();
    }
}

function showHighlightPopup(selection) {
    removeHighlightPopup();
    
    const range = selection.getRangeAt(0);
    const rect = range.getBoundingClientRect();
    
    // Create popup element
    highlightPopup = document.createElement('div');
    highlightPopup.className = 'comet-highlight-popup';
    highlightPopup.innerHTML = `
        <div class="comet-popup-content">
            <button class="comet-popup-btn" data-action="simplify">
                <span class="material-icons">auto_awesome</span>
                Simplify
            </button>
            <button class="comet-popup-btn" data-action="summarize">
                <span class="material-icons">summarize</span>
                Summarize
            </button>
            <button class="comet-popup-btn" data-action="example">
                <span class="material-icons">lightbulb</span>
                Example
            </button>
            <button class="comet-popup-btn" data-action="quiz">
                <span class="material-icons">quiz</span>
                Quiz Me
            </button>
        </div>
    `;
    
    // Style the popup
    highlightPopup.style.cssText = `
        position: fixed;
        top: ${rect.bottom + window.scrollY + 10}px;
        left: ${rect.left + window.scrollX}px;
        background: white;
        border-radius: 12px;
        box-shadow: 0 4px 20px rgba(0,0,0,0.15);
        border: 1px solid #e0e0e0;
        z-index: 10000;
        font-family: 'Inter', sans-serif;
        animation: cometSlideUp 0.2s ease-out;
    `;
    
    // Add CSS for animation
    if (!document.querySelector('#comet-popup-styles')) {
        const style = document.createElement('style');
        style.id = 'comet-popup-styles';
        style.textContent = `
            @keyframes cometSlideUp {
                from { opacity: 0; transform: translateY(10px); }
                to { opacity: 1; transform: translateY(0); }
            }
            
            .comet-popup-content {
                display: flex;
                gap: 4px;
                padding: 8px;
            }
            
            .comet-popup-btn {
                display: flex;
                flex-direction: column;
                align-items: center;
                gap: 4px;
                padding: 8px;
                background: none;
                border: none;
                border-radius: 8px;
                cursor: pointer;
                font-size: 11px;
                color: #5F6368;
                transition: all 0.2s;
                min-width: 60px;
            }
            
            .comet-popup-btn:hover {
                background: #E8F0FE;
                color: #1A73E8;
            }
            
            .comet-popup-btn .material-icons {
                font-size: 18px;
            }
        `;
        document.head.appendChild(style);
    }
    
    // Add event listeners to buttons
    highlightPopup.querySelectorAll('.comet-popup-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const action = btn.dataset.action;
            const selectedText = window.getSelection().toString().trim();
            handleHighlightAction(action, selectedText);
        });
    });
    
    document.body.appendChild(highlightPopup);
}

function removeHighlightPopup() {
    if (highlightPopup) {
        highlightPopup.remove();
        highlightPopup = null;
    }
}

function handleHighlightAction(action, text) {
    removeHighlightPopup();
    
    // Clear current selection
    window.getSelection().removeAllRanges();
    
    switch (action) {
        case 'simplify':
            simplifyText(text);
            break;
        case 'summarize':
            summarizeText(text);
            break;
        case 'example':
            getExample(text);
            break;
        case 'quiz':
            generateQuiz(text);
            break;
    }
}

function simplifyText(text) {
    // Call Comet API to simplify text
    chrome.runtime.sendMessage({
        action: 'callCometAPI',
        type: 'simplify',
        text: text
    }, function(response) {
        showResultPopup('Simplify', response.result);
    });
}

function summarizeText(text) {
    chrome.runtime.sendMessage({
        action: 'callCometAPI',
        type: 'summarize',
        text: text
    }, function(response) {
        showResultPopup('Summary', response.result);
    });
}

function getExample(text) {
    chrome.runtime.sendMessage({
        action: 'callCometAPI',
        type: 'example',
        text: text
    }, function(response) {
        showResultPopup('Example', response.result);
    });
}

function generateQuiz(text) {
    chrome.runtime.sendMessage({
        action: 'callCometAPI',
        type: 'quiz',
        text: text
    }, function(response) {
        showQuizPopup(response.questions);
    });
}

function showResultPopup(title, content) {
    const popup = document.createElement('div');
    popup.className = 'comet-result-popup';
    popup.innerHTML = `
        <div class="comet-result-header">
            <h3>${title}</h3>
            <button class="comet-close-btn">
                <span class="material-icons">close</span>
            </button>
        </div>
        <div class="comet-result-content">
            ${content}
        </div>
        <div class="comet-result-actions">
            <button class="comet-action-btn" id="save-note">
                <span class="material-icons">save</span>
                Save Note
            </button>
            <button class="comet-action-btn" id="copy-text">
                <span class="material-icons"></span>
                Copy
            </button>
        </div>
    `;
    
    // Style and position the popup
    // (Implementation similar to highlight popup)
    
    document.body.appendChild(popup);
}

function summarizePageContent() {
    const pageContent = {
        title: document.title,
        text: getPageText(),
        url: window.location.href
    };
    
    chrome.runtime.sendMessage({
        action: 'callCometAPI',
        type: 'summarizePage',
        content: pageContent
    }, function(response) {
        // Show summary in a nice popup or sidebar
        console.log('Page summary:', response);
    });
}

function getPageText() {
    // Extract main content from page
    const elements = document.querySelectorAll('p, h1, h2, h3, h4, h5, h6, li');
    return Array.from(elements).map(el => el.textContent).join('\n');
}

function createFlashcardsFromPage() {
    const pageContent = getPageText();
    
    chrome.runtime.sendMessage({
        action: 'callCometAPI',
        type: 'flashcards',
        text: pageContent
    }, function(response) {
        // Process and display flashcards
        console.log('Flashcards:', response);
    });
}