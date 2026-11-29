// Vercel serverless function: forwards the chat to Google Gemini.
// The API key stays on the server (environment variable GEMINI_API_KEY); the browser never sees it.
// The browser runs the tools on the app's live data and sends their results back here.
const FALLBACK_MODELS = ['gemini-3.5-flash', 'gemini-3.1-flash-lite', 'gemini-3-flash-preview'];

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST' });
  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(500).json({ error: 'GEMINI_API_KEY is not set in the Vercel project settings' });

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const { system, contents, tools } = body;
  if (!Array.isArray(contents) || contents.length === 0 || contents.length > 80) return res.status(400).json({ error: 'Bad request: contents' });

  const models = [...new Set([process.env.GEMINI_MODEL, ...FALLBACK_MODELS].filter(Boolean))];
  // AI Studio keys (new "AQ." auth keys and older "AIza" keys) use the Gemini API.
  // Vertex AI is only a fallback for keys made in Google Cloud for Vertex.
  const gem = m => `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent`;
  const vtx = m => `https://aiplatform.googleapis.com/v1/publishers/google/models/${encodeURIComponent(m)}:generateContent`;
  const hosts = [gem, vtx];
  const started = Date.now();
  const payload = (thinking) => JSON.stringify({
    systemInstruction: system ? { parts: [{ text: String(system) }] } : undefined,
    contents,
    tools: Array.isArray(tools) && tools.length ? [{ functionDeclarations: tools }] : undefined,
    // Low thinking keeps answers fast; the tools do the heavy lifting.
    generationConfig: { temperature: 0.2, maxOutputTokens: 1500, ...(thinking ? { thinkingConfig: { thinkingLevel: 'low' } } : {}) },
  });
  let last = { status: 502, error: 'No model answered' };
  for (const host of hosts) for (const model of models) {
    try {
      const call = thinking => fetch(host(model), { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key }, body: payload(thinking) });
      let r = await call(true);
      let j = await r.json().catch(() => ({}));
      if (r.status === 400 && /thinking/i.test((j.error && j.error.message) || '')) { r = await call(false); j = await r.json().catch(() => ({})); }
      if (r.ok) {
        const cand = (j.candidates || [])[0] || {};
        return res.status(200).json({ model, ms: Date.now() - started, content: cand.content || { role: 'model', parts: [{ text: '' }] }, finishReason: cand.finishReason || null });
      }
      last = { status: r.status, error: (j.error && j.error.message) || `Gemini returned ${r.status}`, model };
      // Key not accepted by this service (wrong key type, API not enabled, no permission): try the other service.
      if ([400, 401, 403].includes(r.status)) break;
      // Any other error except missing, overloaded or out of quota: stop.
      if (![404, 429, 500, 503].includes(r.status)) return res.status(502).json(last);
    } catch (e) {
      last = { status: 502, error: e.message, model };
    }
  }
  if (/has not been used|is disabled|API key not valid|API_KEY_INVALID|PERMISSION_DENIED/i.test(last.error || '')) {
    last.error = 'The Gemini key was not accepted. Create a key at aistudio.google.com (Get API key → Create API key), put it in Vercel as GEMINI_API_KEY and redeploy. Details: ' + last.error;
  }
  return res.status(last.status === 429 ? 429 : 502).json(last);
}
