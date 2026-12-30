import { useState } from 'react';

const SAMPLE_JOB = `Full Stack Developer (MERN) — Dubai
We need a developer with React, TypeScript, Next.js, Node.js, Express and MongoDB.
Experience with REST APIs, JWT authentication, Redux, Tailwind CSS and GitHub Actions CI/CD.
Knowledge of MySQL, Docker and AWS is a plus. Strong communication and problem solving skills.`;

export default function App() {
  const [mode, setMode] = useState('pdf');
  const [file, setFile] = useState(null);
  const [resumeText, setResumeText] = useState('');
  const [jobText, setJobText] = useState(SAMPLE_JOB);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function analyze() {
    setError('');
    setResult(null);
    setLoading(true);
    try {
      let res;
      if (mode === 'pdf') {
        if (!file) throw new Error('Please choose your resume PDF first');
        const form = new FormData();
        form.append('resume', file);
        form.append('jobText', jobText);
        res = await fetch('/api/analyze-pdf', { method: 'POST', body: form });
      } else {
        res = await fetch('/api/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ resumeText, jobText }),
        });
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Analysis failed');
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const scoreColor = !result ? '#888' : result.score >= 75 ? '#22c55e' : result.score >= 50 ? '#f59e0b' : '#ef4444';

  return (
    <div className="page">
      <header>
        <h1>🤖 AI Resume Analyzer</h1>
        <p>Upload your resume, paste a job description, and get your match score, missing skills and ATS suggestions in seconds.</p>
      </header>

      <main>
        <section className="card">
          <div className="tabs">
            <button className={mode === 'pdf' ? 'active' : ''} onClick={() => setMode('pdf')}>Upload PDF</button>
            <button className={mode === 'text' ? 'active' : ''} onClick={() => setMode('text')}>Paste Text</button>
          </div>

          {mode === 'pdf' ? (
            <label className="upload">
              <input type="file" accept="application/pdf" onChange={(e) => setFile(e.target.files[0])} />
              <span>{file ? `📄 ${file.name}` : 'Click to choose your resume PDF (max 5 MB)'}</span>
            </label>
          ) : (
            <textarea rows={9} placeholder="Paste your resume text here…" value={resumeText} onChange={(e) => setResumeText(e.target.value)} />
          )}

          <label className="label">Job description</label>
          <textarea rows={7} value={jobText} onChange={(e) => setJobText(e.target.value)} />

          <button className="analyze" onClick={analyze} disabled={loading}>
            {loading ? 'Analyzing…' : 'Analyze Resume'}
          </button>
          {error && <p className="error">{error}</p>}
        </section>

        {result && (
          <section className="card results">
            <div className="score-wrap">
              <div className="score-ring" style={{ borderColor: scoreColor, color: scoreColor }}>
                {result.score}%
              </div>
              <div>
                <h2>Match Score</h2>
                <p>{result.score >= 75 ? 'Strong match — apply with confidence.' : result.score >= 50 ? 'Good base — close the gaps below first.' : 'Weak match — improve the resume before applying.'}</p>
                <p className="engine">Engine: {result.engine === 'gemini' ? 'Gemini AI' : 'Smart keyword analysis'}</p>
              </div>
            </div>

            <h3>✅ Matched skills ({result.matchedSkills.length})</h3>
            <div className="chips">{result.matchedSkills.map((s) => <span key={s} className="chip ok">{s}</span>)}</div>

            <h3>⚠️ Missing skills ({result.missingSkills.length})</h3>
            <div className="chips">
              {result.missingSkills.length
                ? result.missingSkills.map((s) => <span key={s} className="chip missing">{s}</span>)
                : <span className="chip ok">None — you cover every required skill</span>}
            </div>

            <h3>📋 Resume checks</h3>
            <ul className="checks">
              {result.checks.map((c) => (
                <li key={c.label}>{c.ok ? '✅' : '❌'} {c.label}</li>
              ))}
            </ul>

            <h3>💡 Suggestions</h3>
            <ul className="suggestions">
              {result.suggestions.map((s, i) => <li key={i}>{s}</li>)}
            </ul>
          </section>
        )}
      </main>

      <footer>Built by Al Nafeel · React · Node.js · Express · Multer · Gemini AI ready</footer>
    </div>
  );
}
