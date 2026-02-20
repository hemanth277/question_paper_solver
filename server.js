require('dotenv').config();
const express = require('express');
const multer = require('multer');
const pdfParse = require('pdf-parse');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ extended: true, limit: '20mb' }));
app.use(express.static('public'));

// Multer - memory storage for PDF + image uploads
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 15 * 1024 * 1024 }, // 15MB
    fileFilter: (req, file, cb) => {
        const allowed = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/gif'];
        if (allowed.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error('Only PDF or image files (JPG, PNG, WEBP) are allowed.'), false);
        }
    }
});

// Gemini Client
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-flash-latest" });

// ── Helper: Solve Question Paper from Text (PDF) ─────────────────────────────
async function solveWithText(text) {
    const prompt = `
You are an expert academic assistant.
Here is the text content of a question paper:
"""
${text}
"""

Your task:
1. Identify and list all questions found in the paper.
2. Provide clear, detailed, and accurate answers for each question.
3. Format your response in a clean, readable way using numbered sections.
4. If there are multiple parts (a, b, c), answer each part clearly.
`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    return response.text();
}

// ── Helper: Solve Question Paper from Image (Upload/Camera) ──────────────────
async function solveWithVision(base64Image, mimeType) {
    const prompt = `
You are an expert academic assistant.
Identify ALL questions visible in this image of a question paper.
Provide clear, detailed, and accurate answers for each question.
Format your response with numbered sections. Answer each sub-part (a, b, c) clearly.
If the image is blurry or unclear, mention which questions were hard to read.
`;

    const imagePart = {
        inlineData: {
            data: base64Image,
            mimeType: mimeType
        },
    };

    const result = await model.generateContent([prompt, imagePart]);
    const response = await result.response;
    return response.text();
}

// ── Route: Upload PDF or Image file ─────────────────────────────────────────
app.post('/solve', upload.single('file'), async (req, res) => {
    try {
        if (!req.file) return res.status(400).json({ error: 'No file uploaded.' });

        let answer;

        if (req.file.mimetype === 'application/pdf') {
            const data = await pdfParse(req.file.buffer);
            const text = data.text.trim();
            if (!text) return res.status(400).json({ error: 'Could not extract text from PDF.' });
            answer = await solveWithText(text);
        } else {
            // Image file
            const base64 = req.file.buffer.toString('base64');
            answer = await solveWithVision(base64, req.file.mimetype);
        }

        res.json({ success: true, answer });
    } catch (err) {
        console.error('Error /solve:', err);
        res.status(500).json({ error: 'Something went wrong: ' + (err.message || err) });
    }
});

// ── Route: Camera capture (base64 image sent as JSON) ────────────────────────
app.post('/solve-camera', async (req, res) => {
    try {
        const { image } = req.body; // "data:image/jpeg;base64,....."
        if (!image) return res.status(400).json({ error: 'No image data received.' });

        const matches = image.match(/^data:(.+);base64,(.+)$/);
        if (!matches) return res.status(400).json({ error: 'Invalid image format.' });

        const mimeType = matches[1];
        const base64 = matches[2];

        const answer = await solveWithVision(base64, mimeType);
        res.json({ success: true, answer });
    } catch (err) {
        console.error('Error /solve-camera:', err);
        res.status(500).json({ error: 'Something went wrong: ' + (err.message || err) });
    }
});

// Fallback to index.html
app.get('/{*path}', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Explicitly bind to 0.0.0.0 to fix Windows localhost IPv6 issues
app.listen(PORT, '0.0.0.0', () => {
    console.log(`✅ Server running at http://127.0.0.1:${PORT}`);
    console.log(`✅ Also try: http://localhost:${PORT}`);
});
