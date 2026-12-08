import { Router } from 'express';

const router = Router();

// Turn the user's prompt into the final prompt, based on the technique
function buildPrompt(technique, prompt, examples) {
  if (technique === 'few-shot' && examples && examples.trim()) {
    return `Here are some examples:\n\n${examples.trim()}\n\nNow do the same for this:\n${prompt}`;
  }
  if (technique === 'chain-of-thought') {
    return `${prompt}\n\nThink step by step, then give the final answer at the end.`;
  }
  return prompt; // zero-shot
}

// Call the AI model (Gemini or Anthropic)
async function callModel({ system, user, temperature }) {
  const provider = (process.env.PROVIDER || 'gemini').toLowerCase();
  const apiKey = process.env.API_KEY;
  const model = process.env.MODEL;

  if (!apiKey) throw new Error('API_KEY is missing in server/.env');
  if (!model) throw new Error('MODEL is missing in server/.env');

  if (provider === 'anthropic') {
    const body = {
      model,
      max_tokens: 1000,
      temperature,
      messages: [{ role: 'user', content: user }],
    };
    if (system) body.system = system;

    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify(body),
    });
    const data = await r.json();
    if (!r.ok) throw new Error(data?.error?.message || 'Anthropic API error');
    return data.content.filter((b) => b.type === 'text').map((b) => b.text).join('\n');
  }

  // Default: Gemini
  const body = {
    contents: [{ role: 'user', parts: [{ text: user }] }],
    generationConfig: { temperature, maxOutputTokens: 1000 },
  };
  if (system) body.systemInstruction = { parts: [{ text: system }] };

  const r = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify(body),
    }
  );
  const data = await r.json();
  if (!r.ok) throw new Error(data?.error?.message || 'Gemini API error');
  const parts = data?.candidates?.[0]?.content?.parts || [];
  return parts.map((p) => p.text || '').join('\n') || '(No text returned)';
}

async function runOne({ prompt, technique, examples, system, temperature }) {
  const sent = buildPrompt(technique, prompt, examples);
  const start = Date.now();
  try {
    const text = await callModel({ system, user: sent, temperature });
    return { ok: true, text, sent, ms: Date.now() - start };
  } catch (err) {
    return { ok: false, error: err.message, sent, ms: Date.now() - start };
  }
}

// Compare two prompts side by side
router.post('/compare', async (req, res) => {
  const { promptA, promptB, technique, examples, systemPrompt, temperature } = req.body;

  if (!promptA?.trim() || !promptB?.trim()) {
    return res.status(400).json({ error: 'Please write both Prompt A and Prompt B.' });
  }

  const temp = Math.min(1, Math.max(0, Number(temperature ?? 0.5)));
  const shared = { technique, examples, system: systemPrompt, temperature: temp };

  const [a, b] = await Promise.all([
    runOne({ ...shared, prompt: promptA }),
    runOne({ ...shared, prompt: promptB }),
  ]);

  res.json({ a, b });
});

export default router;
