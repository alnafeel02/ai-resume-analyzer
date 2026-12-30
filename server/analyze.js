// Skill dictionary: canonical name -> aliases found in resumes / job descriptions
const SKILLS = {
  React: ['react', 'react.js', 'reactjs'],
  'React Native': ['react native'],
  TypeScript: ['typescript'],
  JavaScript: ['javascript', 'es6'],
  'Next.js': ['next.js', 'nextjs'],
  Redux: ['redux'],
  'React Router': ['react router'],
  'Material UI': ['material ui', 'mui'],
  'Tailwind CSS': ['tailwind'],
  HTML5: ['html5', 'html'],
  CSS3: ['css3', 'css'],
  GSAP: ['gsap'],
  Vite: ['vite'],
  Axios: ['axios'],
  Flutter: ['flutter'],
  'Node.js': ['node.js', 'nodejs', 'node'],
  Express: ['express.js', 'express'],
  'REST APIs': ['rest api', 'restful', 'api development'],
  GraphQL: ['graphql'],
  JWT: ['jwt'],
  'PHP': ['php'],
  WordPress: ['wordpress'],
  Python: ['python'],
  Java: ['java'],
  'C#': ['c#', '.net'],
  MongoDB: ['mongodb', 'mongo'],
  Mongoose: ['mongoose'],
  MySQL: ['mysql'],
  SQL: ['sql'],
  PostgreSQL: ['postgresql', 'postgres'],
  Supabase: ['supabase'],
  Firebase: ['firebase'],
  Redis: ['redis'],
  Git: ['git'],
  GitHub: ['github'],
  'GitHub Actions': ['github actions'],
  'CI/CD': ['ci/cd', 'continuous integration'],
  Docker: ['docker'],
  Kubernetes: ['kubernetes'],
  AWS: ['aws', 'amazon web services'],
  Azure: ['azure'],
  Vercel: ['vercel'],
  Render: ['render.com', 'render'],
  Postman: ['postman'],
  Figma: ['figma'],
  Multer: ['multer'],
  'Active Directory': ['active directory'],
  'Microsoft 365': ['microsoft 365', 'office 365', 'm365'],
  'IT Support': ['it support', 'desktop support', 'helpdesk', 'help desk'],
  Networking: ['networking', 'tcp/ip', 'dns', 'dhcp'],
  'Windows Server': ['windows server'],
  Linux: ['linux'],
  'Machine Learning': ['machine learning', 'ml models'],
  'AI / LLM APIs': ['openai', 'gemini', 'llm', 'chatgpt', 'generative ai'],
  'Data Analysis': ['data analysis', 'excel', 'power bi'],
  Testing: ['jest', 'unit testing', 'testing'],
  Agile: ['agile', 'scrum', 'jira'],
  'Communication': ['communication'],
  'Teamwork': ['teamwork', 'team player'],
  'Problem Solving': ['problem solving', 'troubleshooting'],
};

function findSkills(text) {
  const lower = text.toLowerCase();
  const found = [];
  for (const [skill, aliases] of Object.entries(SKILLS)) {
    const hit = aliases.some((a) => {
      const escaped = a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return new RegExp(`(?<![a-z0-9])${escaped}(?![a-z0-9])`).test(lower);
    });
    if (hit) found.push(skill);
  }
  return found;
}

function sectionChecks(text) {
  const lower = text.toLowerCase();
  return [
    { label: 'Email address', ok: /[\w.+-]+@[\w-]+\.[\w.]+/.test(text) },
    { label: 'Phone number', ok: /(\+?\d[\d\s-]{7,}\d)/.test(text) },
    { label: 'Experience section', ok: /(experience|employment|work history)/.test(lower) },
    { label: 'Education section', ok: /(education|degree|bachelor|master|mca|bca|b\.?tech)/.test(lower) },
    { label: 'Skills section', ok: /(skills|technologies|tech stack)/.test(lower) },
    { label: 'Projects mentioned', ok: /(project|github|portfolio)/.test(lower) },
    { label: 'Quantified results (numbers/%)', ok: /\d+\s*(%|\+|years|users|clients)/.test(lower) },
  ];
}

function analyzeLocally(resumeText, jobText) {
  const resumeSkills = findSkills(resumeText);
  const jobSkills = findSkills(jobText);
  const matched = jobSkills.filter((s) => resumeSkills.includes(s));
  const missing = jobSkills.filter((s) => !resumeSkills.includes(s));

  const checks = sectionChecks(resumeText);
  const checksPassed = checks.filter((c) => c.ok).length;

  // Score: 70% skill match against the job, 30% resume completeness
  const skillScore = jobSkills.length ? matched.length / jobSkills.length : 0.5;
  const completeness = checksPassed / checks.length;
  const score = Math.round((skillScore * 0.7 + completeness * 0.3) * 100);

  const suggestions = [];
  if (missing.length) {
    suggestions.push(`Add these job-required skills if you genuinely know them: ${missing.slice(0, 8).join(', ')}.`);
  }
  for (const c of checks.filter((c) => !c.ok)) {
    suggestions.push(`Missing or unclear: ${c.label}. ATS systems look for this.`);
  }
  if (resumeText.split(/\s+/).length < 250) {
    suggestions.push('Resume looks short. Add project details, responsibilities and measurable results.');
  }
  if (!suggestions.length) {
    suggestions.push('Strong match. Tailor your summary line to mirror the job title before applying.');
  }

  return {
    score,
    matchedSkills: matched,
    missingSkills: missing,
    resumeSkills,
    checks,
    suggestions,
    engine: 'local',
  };
}

async function analyzeWithGemini(resumeText, jobText, apiKey) {
  const prompt = `You are an ATS resume expert. Compare the resume with the job description.
Reply ONLY with JSON in this shape:
{"score": <0-100>, "matchedSkills": [...], "missingSkills": [...], "suggestions": ["...", "..."]}
Resume:\n${resumeText.slice(0, 8000)}\n\nJob description:\n${jobText.slice(0, 4000)}`;

  let res;
  for (const model of ['gemini-flash-latest', 'gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-2.5-flash-lite']) {
    res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
      }
    );
    if (res.ok) break;
    console.error(`Gemini model ${model} failed: ${res.status}`);
  }
  if (!res.ok) throw new Error(`Gemini API ${res.status}`);
  const data = await res.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
  const json = JSON.parse(text.replace(/```json|```/g, '').trim());
  return { ...json, engine: 'gemini' };
}

async function analyze(resumeText, jobText) {
  const local = analyzeLocally(resumeText, jobText);
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return local;
  try {
    const ai = await analyzeWithGemini(resumeText, jobText, apiKey);
    // Keep local section checks; AI provides score/skills/suggestions
    return { ...local, ...ai, checks: local.checks, resumeSkills: local.resumeSkills };
  } catch {
    return local;
  }
}

module.exports = { analyze, findSkills };
