# AI Resume Analyzer

Upload a resume PDF (or paste resume text), paste a job description, and instantly get:

- **Match score** against the job
- **Matched & missing skills**
- **ATS resume checks** (email, phone, sections, quantified results)
- **Improvement suggestions**

## Tech stack

- **Frontend:** React + Vite
- **Backend:** Node.js + Express + Multer (PDF upload) + pdf-parse
- **AI:** Google Gemini API (optional — set `GEMINI_API_KEY`; without it, a smart keyword/skill analysis engine runs so the demo always works)

## Run locally

```bash
npm install
npm run build     # builds the React client
npm start         # http://localhost:5000
```

For AI-powered analysis, create a `.env` file:

```
GEMINI_API_KEY=your_key_here
```

## API

- `POST /api/analyze` — JSON `{ resumeText, jobText }`
- `POST /api/analyze-pdf` — multipart form: `resume` (PDF) + `jobText`
- `GET /api/health`

Built by **Al Nafeel** — MERN / Full Stack Developer, Dubai, UAE.
