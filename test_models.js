require('dotenv').config();
const { GoogleGenerativeAI } = require('@google/generative-ai');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

async function listModels() {
    try {
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
        // We can't list models directly with the SDK easily in all versions, 
        // but the error message suggested it. 
        // Actually, to list models I might need to make a raw REST call or use a specific SDK method if available.
        // Let's try to just use 'gemini-pro' as a fallback test or try a known stable model if I can't list.

        // But wait, the previous error was from the SDK.
        // Let's try to fetch the model list using a raw fetch if the SDK doesn't expose it easily 
        // (The node SDK usually doesn't expose listModels on the main client object in older versions, 
        // but let's check if the user installed the latest).
        // Actually, let's just try to run a script that tries a few common model names and prints which one works.

        const modelsToTry = [
            "gemini-1.5-flash",
            "gemini-1.5-flash-latest",
            "gemini-1.5-flash-001",
            "gemini-1.0-pro",
            "gemini-pro",
            "gemini-pro-vision"
        ];

        console.log("Testing models...");

        for (const modelName of modelsToTry) {
            try {
                const m = genAI.getGenerativeModel({ model: modelName });
                await m.generateContent("Hello");
                console.log(`SUCCESS: ${modelName} is working.`);
                return;
            } catch (e) {
                console.log(`FAILED: ${modelName} - ${e.message.split(':')[0]}`);
            }
        }
    } catch (error) {
        console.error("Error:", error);
    }
}

listModels();
