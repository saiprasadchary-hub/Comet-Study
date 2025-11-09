// Background service worker for Comet LearnMate
const COMET_API_URL = 'https://api.perplexity.ai/chat/completions';

// Initialize extension
chrome.runtime.onInstalled.addListener(() => {
    console.log('Comet LearnMate installed');
    
    // Set default settings
    chrome.storage.local.set({
        highlightToolsActive: true,
        recentNotes: [],
        studySessions: [],
        apiKey: ''
    });
});

// Handle API calls
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'callCometAPI') {
        handleCometAPIRequest(request, sender, sendResponse);
        return true; // Keep message channel open for async response
    }
});

async function handleCometAPIRequest(request, sender, sendResponse) {
    try {
        const apiKey = await getApiKey();
        
        if (!apiKey) {
            sendResponse({ error: 'API key not configured. Please set your API key in settings.' });
            return;
        }

        console.log('Making API request:', request.type);
        const response = await callCometAPI(apiKey, request);
        sendResponse({ success: true, result: response });
    } catch (error) {
        console.error('Comet API error:', error);
        sendResponse({ error: error.message });
    }
}

async function callCometAPI(apiKey, request) {
    const payload = buildPayload(request);
    
    console.log('API Payload:', JSON.stringify(payload, null, 2));
    
    const response = await fetch(COMET_API_URL, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload)
    });
    
    if (!response.ok) {
        const errorText = await response.text();
        console.error('API Response error:', response.status, errorText);
        throw new Error(`API request failed: ${response.status} - ${response.statusText}`);
    }
    
    const data = await response.json();
    console.log('API Response:', data);
    return processAPIResponse(data, request.type);
}

function buildPayload(request) {
    let messages = [];
    
    // Add conversation history if available
    if (request.history && request.history.length > 0) {
        messages = [...request.history];
    }
    
    // Add the current message
    switch (request.type) {
        case 'tutor':
            // For chat conversations
            if (request.message) {
                messages.push({
                    role: "user",
                    content: request.message
                });
            }
            break;
            
        case 'simplify':
            messages = [{
                role: "user",
                content: `Simplify this text for a student in simple, easy-to-understand language: "${request.text}"`
            }];
            break;
            
        case 'summarize':
            messages = [{
                role: "user",
                content: `Summarize this text in 3-5 concise bullet points: "${request.text}"`
            }];
            break;
            
        case 'example':
            messages = [{
                role: "user",
                content: `Provide a clear, real-world example for this concept: "${request.text}"`
            }];
            break;
            
        case 'quiz':
            messages = [{
                role: "user",
                content: `Generate 2 multiple choice questions about this text with 4 options each: "${request.text}"`
            }];
            break;
            
        case 'summarizePage':
            messages = [{
                role: "user",
                content: `Summarize this webpage content in a structured format with key takeaways: ${request.content?.text?.substring(0, 4000) || request.text}`
            }];
            break;
            
        case 'flashcards':
            messages = [{
                role: "user",
                content: `Create 5 flashcards from this content with clear questions and answers: ${request.text?.substring(0, 3000)}`
            }];
            break;

        case 'keypoints':
            messages = [{
                role: "user",
                content: `Extract the key points from this content in a bulleted list: ${request.text?.substring(0, 3000)}`
            }];
            break;
            
        default:
            // Default chat behavior
            if (request.message) {
                messages.push({
                    role: "user",
                    content: request.message
                });
            }
            break;
    }

    // Use sonar model for better performance
    const basePayload = {
        model: "sonar",
        messages: messages,
        max_tokens: 1000,
        temperature: 0.7
    };
    
    return basePayload;
}

function processAPIResponse(data, type) {
    console.log('Processing API response:', data);
    
    if (data.choices && data.choices[0] && data.choices[0].message) {
        return data.choices[0].message.content;
    }
    
    if (data.choices && data.choices[0] && data.choices[0].text) {
        return data.choices[0].text;
    }
    
    throw new Error('Unexpected API response format');
}

async function getApiKey() {
    return new Promise((resolve) => {
        chrome.storage.local.get(['apiKey'], (result) => {
            resolve(result.apiKey || '');
        });
    });
}

// Handle side panel
chrome.sidePanel
    .setPanelBehavior({ openPanelOnActionClick: true })
    .catch((error) => console.error(error));