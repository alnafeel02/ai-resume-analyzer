require('dotenv').config();
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const pdfParse = require('pdf-parse');
const { analyze } = require('./analyze');

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') cb(null, true);
    else cb(new Error('Only PDF resumes are supported'));
  },
});

app.get('/api/health', (req, res) => {
  res.json({ ok: true, aiEnabled: Boolean(process.env.GEMINI_API_KEY) });
});

// Analyze from pasted text
app.post('/api/analyze', async (req, res) => {
  const { resumeText, jobText } = req.body || {};
  if (!resumeText || !jobText) {
    return res.status(400).json({ error: 'Resume text and job description are required' });
  }
  const result = await analyze(resumeText, jobText);
  res.json(result);
});

// Analyze from an uploaded PDF resume
app.post('/api/analyze-pdf', upload.single('resume'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'Please upload a PDF resume' });
    const jobText = req.body.jobText;
    if (!jobText) return res.status(400).json({ error: 'Job description is required' });
    const parsed = await pdfParse(req.file.buffer);
    if (!parsed.text.trim()) {
      return res.status(422).json({ error: 'Could not read text from this PDF. Try pasting the resume text instead.' });
    }
    const result = await analyze(parsed.text, jobText);
    res.json({ ...result, resumePreview: parsed.text.slice(0, 400) });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Analysis failed' });
  }
});

// Serve the built React client in production
const clientDist = path.join(__dirname, '..', 'client', 'dist');
app.use(express.static(clientDist));
app.get('*', (req, res) => res.sendFile(path.join(clientDist, 'index.html')));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`AI Resume Analyzer running on port ${PORT}`));
