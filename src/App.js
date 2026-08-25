import React, { useState } from 'react';
import './App.css';

function App() {
  const [symptoms, setSymptoms] = useState('');
  const [response, setResponse] = useState('');
  const [loading, setLoading] = useState(false);
  const [apiUsed, setApiUsed] = useState('');
  const [error, setError] = useState('');

  const analyzeSymptoms = async () => {
    const trimmed = symptoms.trim();
    if (!trimmed) {
      setError('Describe your symptoms before starting the analysis.');
      return;
    }

    setLoading(true);
    setResponse('');
    setApiUsed('');
    setError('');

    const prompt = `As a medical information assistant, provide educational guidance for these symptoms:\n\nSymptoms: ${trimmed}\n\nFormat your response with exactly these sections:\n🔍 LIKELY CONDITIONS:\n• Condition 1: brief explanation\n• Condition 2: brief explanation\n• Condition 3: brief explanation\n\n⚡ RECOMMENDED ACTIONS:\n• Action 1\n• Action 2\n• Action 3\n\n🚨 SEEK IMMEDIATE CARE IF:\n• Warning sign 1\n• Warning sign 2\n\nKeep it under 300 words. Do not claim a diagnosis. Make clear that this is educational information only.`;

    try {
      const geminiResponse = await callGeminiAPI(prompt);
      setResponse(geminiResponse);
      setApiUsed('Google Gemini');
      return;
    } catch (geminiError) {
      console.warn('Gemini unavailable:', geminiError.message);
    }

    try {
      const hfResponse = await callHuggingFaceAPI(prompt);
      setResponse(hfResponse);
      setApiUsed('Hugging Face');
    } catch (hfError) {
      console.error('AI services unavailable:', hfError);
      setError('The analysis service is currently unavailable. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  const callGeminiAPI = async (prompt) => {
    const apiKey = process.env.REACT_APP_GEMINI_API_KEY;
    if (!apiKey) throw new Error('Gemini key missing');

    const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-goog-api-key': apiKey },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
    });

    if (!response.ok) throw new Error(`Gemini request failed: ${response.status}`);
    const data = await response.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error('Empty Gemini response');
    return text;
  };

  const callHuggingFaceAPI = async (prompt) => {
    const apiKey = process.env.REACT_APP_HUGGINGFACE_API_KEY;
    if (!apiKey) throw new Error('Hugging Face key missing');

    const response = await fetch('https://api-inference.huggingface.co/models/microsoft/BioGPT-Large', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        inputs: prompt,
        parameters: { max_new_tokens: 300, temperature: 0.5, do_sample: true, return_full_text: false }
      })
    });

    if (!response.ok) throw new Error(`Hugging Face request failed: ${response.status}`);
    const data = await response.json();
    const generated = data?.[0]?.generated_text;
    if (!generated) throw new Error('Empty Hugging Face response');
    return generated;
  };

  const formatResponse = (text) => {
    const sections = text.split(/(?=🔍|⚡|🚨)/).filter(Boolean);
    return sections.map((section, index) => {
      const lines = section.split('\n').map((line) => line.trim()).filter(Boolean);
      const title = lines[0];
      const content = lines.slice(1);
      return (
        <article key={`${title}-${index}`} className="response-section-item">
          <h4 className="section-title">{title}</h4>
          <ul className="section-content">
            {content.map((line, lineIndex) => (
              <li key={lineIndex} className="bullet-point">
                {line.replace(/^•\s*/, '')}
              </li>
            ))}
          </ul>
        </article>
      );
    });
  };

  return (
    <div className="App">
      <div className="shell">
        <header className="hero">
          <div>
            <span className="eyebrow">AI HEALTH INSIGHT</span>
            <h1>Understand your symptoms.<br /><span>Start with clarity.</span></h1>
            <p>Describe what you are experiencing and receive concise, educational guidance in a calm, easy-to-scan interface.</p>
          </div>
          <div className="status"><span className="status-dot" /> AI assistant</div>
        </header>

        <main className="layout">
          <section className="card glass input-wrap">
            <div className="section-head">
              <div className="icon">✦</div>
              <div>
                <span className="eyebrow">SYMPTOM INPUT</span>
                <h2>Tell us what you feel</h2>
                <p>Keep it simple: duration, intensity and key symptoms help.</p>
              </div>
            </div>

            <label htmlFor="symptoms">Your symptoms</label>
            <textarea
              id="symptoms"
              value={symptoms}
              onChange={(e) => setSymptoms(e.target.value)}
              placeholder="Example: headache, mild fever and fatigue for two days..."
              maxLength={1000}
            />
            <div className="meta"><span>Educational guidance only</span><span>{symptoms.length}/1000</span></div>

            <button className="analyze-btn" onClick={analyzeSymptoms} disabled={loading || !symptoms.trim()}>
              {loading ? 'Analyzing…' : 'Analyze symptoms'}
            </button>
            <p className="hint">Tip: Ctrl + Enter is supported.</p>
          </section>

          <section className="card glass result-card">
            {loading ? (
              <div className="loading">
                <div className="spinner" />
                <p>Reviewing your symptoms…</p>
              </div>
            ) : error ? (
              <div className="error">
                <strong>Unable to analyze right now</strong>
                <p>{error}</p>
                <button onClick={() => setError('')}>Try again</button>
              </div>
            ) : response ? (
              <>
                <div className="section-head">
                  <div className="icon">◌</div>
                  <div>
                    <span className="eyebrow">ANALYSIS</span>
                    <h2>What the AI suggests</h2>
                    <p>Generated as educational information, not a diagnosis.</p>
                  </div>
                </div>
                <div className="api-badge">Powered by {apiUsed}</div>
                <div className="response">{formatResponse(response)}</div>
              </>
            ) : (
              <div className="empty">
                <div>
                  <div className="emoji">◌</div>
                  <h3>Your analysis appears here</h3>
                  <p>Enter a symptom description on the left. We’ll turn it into a concise set of possible considerations, practical next steps and red flags.</p>
                </div>
              </div>
            )}
          </section>
        </main>

        <footer className="disclaimer">
          ⚠️ <strong>Medical disclaimer:</strong> This tool is for educational information only and is not a substitute for professional medical advice, diagnosis or treatment. Seek qualified medical care for urgent or persistent symptoms.
        </footer>
      </div>
    </div>
  );
}

export default App;
