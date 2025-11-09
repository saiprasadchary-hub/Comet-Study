const express = require('express');
const app = express();

app.post('/chat', async (req, res) => {
    // Your current AI code from background.js goes here
    const response = "AI response from Cloud Run";
    res.json({result: response});
});

app.listen(8080, () => console.log('Running on Cloud Run'));