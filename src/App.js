import React, { useState } from 'react';
import './App.css';

function App() {
  const [symptoms, setSymptoms] = useState('');
  const [response, setResponse] = useState('');
  const [loading, setLoading] = useState(false);
  const [apiUsed, setApiUsed] = useState('');
  const [error, setError] = useState('');

  const analyzeSymptoms = async () => {
    const text = symptoms.trim();
    if (!text) return;

    setLoading(true);
    setResponse('');
    setApiUsed('');
    setError('');

    const prompt = `You are a medical information assistant. Provide educational, non-diagnostic information about these symptoms: ${text}

Use exactly these sections:
LIKELY CONDITIONS:
- Give up to 3 possibilities with brief context. Do not claim certainty.

RECOMMENDED ACTIONS:
- Give safe, general next steps.

SEEK IMMEDIATE CARE IF:
- List important emergency warning signs.

Keep the response under 300 words. Clearly state that this is not a diagnosis.`;

    try {
      const result = await callGeminiAPI(prompt);
      setResponse(result);
      setApiUsed('Google Gemini');
    } catch (geminiError) {
      setError('The AI service is currently unavailable. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  const callGeminiAPI = async (prompt) => {
    const apiKey = process.env.REACT_APP_GEMINI_API_KEY;
    if (!apiKey) throw new Error('Gemini API key is not configured.');

    const result = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-goog-api-key': apiKey,
        },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
      }
    );

    if (!result.ok) throw new Error('Gemini request failed.');

    const data = await result.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error('Gemini returned no usable response.');
    return text;
  };

  const formatResponse = (text) =>
    text.split(/(?=LIKELY CONDITIONS:|RECOMMENDED ACTIONS:|SEEK IMMEDIATE CARE IF:)/i)
      .filter(Boolean)
      .map((section, index) => {
        const lines = section.split('\n').map((line) => line.trim()).filter(Boolean);
        const title = lines[0]?.replace(/:$/, '') || 'Analysis';
        const items = lines.slice(1);
        return (
          <article className="response-section-item" key={`${title}-${index}`}>
            <h4 className="section-title">{title}</h4>
            <ul className="section-content">
              {items.map((line, itemIndex) => (
                <li className="bullet-point" key={`${itemIndex}-${line}`}>{line.replace(/^[-•]\s*/, '')}</li>
              ))}
            </ul>
          </article>
        );
      });

  const handleKeyDown = (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') analyzeSymptoms();
  };

  return (
    <div className="App">
      <div className="shell">
        <header className="hero">
          <div>
            <span className="eyebrow">HEALTH INFORMATION</span>
            <h1>Understand your<br />symptoms better.</h1>
            <p>Describe what you are experiencing and get concise, educational AI insights to help you decide what to discuss with a healthcare professional.</p>
          </div>
          <span className="status"><span className="status-dot" /> AI READY</span>
        </header>

        <main className="layout">
          <section className="card glass input-card">
            <div className="section-head">
              <div className="icon">⌁</div>
              <div><span className="eyebrow">SYMPTOM CHECK</span><h2>What are you feeling?</h2><p>Be as specific as you can.</p></div>
            </div>
            <div className="input-wrap">
              <label htmlFor="symptoms">Your symptoms</label>
              <textarea id="symptoms" value={symptoms} maxLength={1000} onChange={(e) => setSymptoms(e.target.value)} onKeyDown={handleKeyDown} placeholder="Example: headache and fatigue for two days..." />
              <div className="meta"><span>Ctrl / ⌘ + Enter to analyze</span><span>{symptoms.length}/1000</span></div>
              <button className="analyze-btn" onClick={analyzeSymptoms} disabled={loading || !symptoms.trim()}>{loading ? 'Analyzing…' : 'Analyze symptoms  →'}</button>
              <p className="hint">Educational information only · Not a medical diagnosis</p>
            </div>
          </section>

          <section className="card glass result-card">
            <div className="section-head">
              <div className="icon">✦</div>
              <div><span className="eyebrow">AI INSIGHTS</span><h2>Your analysis</h2><p>{apiUsed ? `Generated with ${apiUsed}` : 'Your results will appear here.'}</p></div>
            </div>

            {loading && <div className="loading"><div><div className="spinner" /><p>Reviewing the information you provided…</p></div></div>}

            {!loading && error && <div className="error"><strong>Unable to analyze right now</strong><p>{error}</p></div>}

            {!loading && !error && !response && (
              <div className="empty"><div><div className="emoji">◌</div><h3>Ready when you are</h3><p>Enter your symptoms on the left. We’ll organize the response into clear sections so it is easier to understand.</p></div></div>
            )}

            {!loading && response && <div className="response">{formatResponse(response)}</div>}
          </section>
        </main>

        <footer className="disclaimer">
          <strong>Important:</strong> This tool provides general educational information and is not a substitute for professional medical advice, diagnosis, or treatment. For urgent or severe symptoms, seek appropriate medical care.
        </footer>
      </div>
    </div>
  );
}

export default App;
