require('dotenv').config();

const API_KEY = process.env.GEMINI_API_KEY;
const URL = `https://generativelanguage.googleapis.com/v1beta/models?key=${API_KEY}`;

async function checkModels() {
    try {
        console.log('Querying API for available models...');
        const res = await fetch(URL);

        if (!res.ok) {
            console.error(`Error ${res.status}: ${res.statusText}`);
            const text = await res.text();
            console.error('Response:', text);
            return;
        }

        const data = await res.json();
        if (data.models) {
            console.log('\n✅ Available Models for this Key:');
            data.models.forEach(m => {
                // Filter for generateContent supported models
                if (m.supportedGenerationMethods && m.supportedGenerationMethods.includes('generateContent')) {
                    console.log(`- ${m.name}`);
                }
            });
        } else {
            console.log('No models found in response.');
        }
    } catch (err) {
        console.error('Network Error:', err.message);
    }
}

checkModels();
