import { useEffect, useState } from 'react';
import { comparePrompts, getPrompts, savePrompt, deletePrompt } from './api.js';

const TECHNIQUES = {
  'zero-shot': 'Zero-shot: the prompt is sent as it is, with no examples.',
  'few-shot': 'Few-shot: your examples are added before the prompt so the AI copies the pattern.',
  'chain-of-thought': 'Chain-of-thought: "think step by step" is added so the AI shows its reasoning.',
};

export default function App() {
  const [promptA, setPromptA] = useState('Write about Python lists.');
  const [promptB, setPromptB] = useState(
    'Explain Python lists to a beginner in 5 bullet points. Add one short code example.'
  );
  const [technique, setTechnique] = useState('zero-shot');
  const [examples, setExamples] = useState('');
  const [systemPrompt, setSystemPrompt] = useState('');
  const [temperature, setTemperature] = useState(0.5);

  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [library, setLibrary] = useState([]);
  const [title, setTitle] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    loadLibrary();
  }, []);

  async function loadLibrary() {
    try {
      setLibrary(await getPrompts());
    } catch (e) {
      setError('Could not load the library. Is the server running?');
    }
  }

  async function handleRun() {
    setError('');
    setNotice('');
    setLoading(true);
    setResults(null);
    try {
      const data = await comparePrompts({
        promptA,
        promptB,
        technique,
        examples,
        systemPrompt,
        temperature,
      });
      setResults(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleSave(which) {
    setError('');
    setNotice('');
    const text = which === 'A' ? promptA : promptB;
    if (!title.trim()) {
      setError('Add a title before saving a prompt.');
      return;
    }
    try {
      await savePrompt({ title, promptText: text, technique, systemPrompt, examples });
      setTitle('');
      setNotice(`Prompt ${which} saved to your library.`);
      loadLibrary();
    } catch (e) {
      setError(e.message);
    }
  }

  async function handleDelete(id) {
    try {
      await deletePrompt(id);
      setLibrary((items) => items.filter((p) => p._id !== id));
    } catch (e) {
      setError(e.message);
    }
  }

  function handleLoad(item, which) {
    if (which === 'A') setPromptA(item.promptText);
    else setPromptB(item.promptText);
    setTechnique(item.technique);
    setSystemPrompt(item.systemPrompt || '');
    setExamples(item.examples || '');
  }

  return (
    <div className="page">
      <header className="top">
        <h1>Prompt Lab</h1>
        <p>Write two prompts, run them on the same AI model, and see which one works better.</p>
      </header>

      <main className="layout">
        <section className="bench">
          <div className="settings">
            <label>
              Technique
              <select value={technique} onChange={(e) => setTechnique(e.target.value)}>
                <option value="zero-shot">Zero-shot</option>
                <option value="few-shot">Few-shot</option>
                <option value="chain-of-thought">Chain-of-thought</option>
              </select>
            </label>

            <label>
              Temperature: <strong>{temperature}</strong>
              <input
                type="range"
                min="0"
                max="1"
                step="0.1"
                value={temperature}
                onChange={(e) => setTemperature(Number(e.target.value))}
              />
              <span className="hint">Low = focused. High = creative.</span>
            </label>
          </div>
          <p className="hint">{TECHNIQUES[technique]}</p>

          <label>
            System prompt (optional)
            <textarea
              rows={2}
              value={systemPrompt}
              onChange={(e) => setSystemPrompt(e.target.value)}
              placeholder="Example: You are a friendly teacher for school students."
            />
          </label>

          {technique === 'few-shot' && (
            <label>
              Examples
              <textarea
                rows={4}
                value={examples}
                onChange={(e) => setExamples(e.target.value)}
                placeholder={'Input: Great phone -> Output: Positive\nInput: Battery dies fast -> Output: Negative'}
              />
            </label>
          )}

          <div className="pair">
            <label className="slot a">
              Prompt A
              <textarea rows={6} value={promptA} onChange={(e) => setPromptA(e.target.value)} />
            </label>
            <label className="slot b">
              Prompt B
              <textarea rows={6} value={promptB} onChange={(e) => setPromptB(e.target.value)} />
            </label>
          </div>

          <div className="actions">
            <button className="primary" onClick={handleRun} disabled={loading}>
              {loading ? 'Running both prompts...' : 'Run and compare'}
            </button>
          </div>

          {error && <p className="msg error" role="alert">{error}</p>}
          {notice && <p className="msg ok">{notice}</p>}

          {results && (
            <div className="pair results">
              <Result label="A" data={results.a} />
              <Result label="B" data={results.b} />
            </div>
          )}
        </section>

        <aside className="library">
          <h2>Prompt library</h2>
          <div className="save-row">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Title for the prompt"
            />
            <div className="save-buttons">
              <button onClick={() => handleSave('A')}>Save A</button>
              <button onClick={() => handleSave('B')}>Save B</button>
            </div>
          </div>

          {library.length === 0 ? (
            <p className="hint">No saved prompts yet. Save your best prompt to build your library.</p>
          ) : (
            <ul>
              {library.map((p) => (
                <li key={p._id}>
                  <strong>{p.title}</strong>
                  <span className="tag">{p.technique}</span>
                  <p>{p.promptText}</p>
                  <div className="item-actions">
                    <button onClick={() => handleLoad(p, 'A')}>Load into A</button>
                    <button onClick={() => handleLoad(p, 'B')}>Load into B</button>
                    <button className="danger" onClick={() => handleDelete(p._id)}>Delete</button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </main>
    </div>
  );
}

function Result({ label, data }) {
  return (
    <div className={`result ${label.toLowerCase()}`}>
      <h3>
        Answer {label} <span className="time">{(data.ms / 1000).toFixed(1)}s</span>
      </h3>
      {data.ok ? <pre>{data.text}</pre> : <p className="msg error">{data.error}</p>}
      <details>
        <summary>See the exact prompt sent</summary>
        <pre>{data.sent}</pre>
      </details>
    </div>
  );
}
