// Gọi AI (Google Gemini miễn phí hoặc Anthropic) dùng chung cho các phần. Không có key -> trả null.
import { fetchText } from './lib.js';

export const aiEnabled = () => !!(process.env.GEMINI_API_KEY || process.env.ANTHROPIC_API_KEY);
export const aiName = () => (process.env.ANTHROPIC_API_KEY ? 'Anthropic' : process.env.GEMINI_API_KEY ? 'Google Gemini' : null);
let calls = 0;
const MAX_CALLS = Number(process.env.AI_MAX_CALLS || 40); // giới hạn số lần gọi mỗi lần chạy

function hide(msg) {
  let s = String(msg || '');
  for (const k of [process.env.GEMINI_API_KEY, process.env.ANTHROPIC_API_KEY]) if (k) s = s.split(k).join('***');
  return s.slice(0, 300);
}

// Trả { text, provider, model } hoặc ném lỗi
export async function askAI(prompt, { json = false, maxTokens = 3000 } = {}) {
  if (!aiEnabled()) return null;
  if (calls >= MAX_CALLS) throw new Error('đã hết lượt gọi AI cho lần chạy này');
  calls++;
  const anth = process.env.ANTHROPIC_API_KEY, gem = process.env.GEMINI_API_KEY;
  try {
    if (anth) {
      const model = process.env.AI_MODEL || 'claude-sonnet-5-5';
      const j = JSON.parse(await fetchText('https://api.anthropic.com/v1/messages', {
        method: 'POST', timeout: 180000, headers: { 'x-api-key': anth, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
        body: JSON.stringify({ model, max_tokens: maxTokens, messages: [{ role: 'user', content: json ? `${prompt}\n\nChỉ trả về JSON hợp lệ, không giải thích thêm.` : prompt }] }),
      }, 2));
      return { provider: 'Anthropic', model, text: (j.content || []).map((c) => c.text || '').join('') };
    }
    // thử lần lượt các model; quá tải (503/429) thì chờ rồi thử lại, model không tồn tại (404) thì sang model kế
    const models = [...new Set([process.env.AI_MODEL, 'gemini-flash-latest', 'gemini-flash-lite-latest', 'gemini-2.5-flash'].filter(Boolean))];
    const body = { contents: [{ parts: [{ text: prompt }] }], generationConfig: { maxOutputTokens: maxTokens, ...(json ? { responseMimeType: 'application/json' } : {}) } };
    let lastErr;
    for (const model of models) {
      for (const wait of [0, 20000, 60000]) {
        if (wait) await new Promise((r) => setTimeout(r, wait));
        try {
          const j = JSON.parse(await fetchText(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${gem}`, {
            method: 'POST', timeout: 180000, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
          }, 1));
          const text = (j.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('');
          if (!text) throw new Error(`HTTP 200 trả về rỗng (${j.candidates?.[0]?.finishReason || 'không rõ lý do'})`);
          return { provider: 'Google Gemini', model, text };
        } catch (e) {
          lastErr = e;
          if (!/HTTP (503|429|500)|rỗng/.test(e.message)) break; // lỗi khác (vd 404 model không có) -> sang model kế
        }
      }
    }
    throw lastErr;
  } catch (e) {
    throw new Error(hide(e.message));
  }
}

export async function askJSON(prompt, opts) {
  const r = await askAI(prompt, { ...opts, json: true });
  if (!r) return null;
  const t = r.text.trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
  const start = t.search(/[[{]/);
  const end = Math.max(t.lastIndexOf('}'), t.lastIndexOf(']'));
  return { ...r, data: JSON.parse(t.slice(start, end + 1)) };
}
export const aiError = (e) => hide(e?.message || e);
