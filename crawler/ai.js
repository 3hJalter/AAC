// Gọi AI (Google Gemini miễn phí hoặc Anthropic) dùng chung cho các phần. Không có key -> trả null.
import { fetchText } from './lib.js';

export const aiEnabled = () => !!(process.env.GEMINI_API_KEY || process.env.ANTHROPIC_API_KEY);
export const aiName = () => (process.env.ANTHROPIC_API_KEY ? 'Anthropic' : process.env.GEMINI_API_KEY ? 'Google Gemini' : null);
let calls = 0;
const DEAD = new Set();          // model trả 404/403/400 trong lần chạy này
const NO_THINK_CFG = new Set();  // model không nhận thinkingConfig
let GOOD = null;                 // model đã gọi thành công gần nhất → thử trước
let LIST = null;
const FALLBACK = ['gemini-flash-latest', 'gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-3.5-flash-lite', 'gemini-flash-lite-latest'];
// Danh sách model Flash đang có (API ListModels), bản mới nhất trước, bản thường trước bản Lite
async function geminiModels(key) {
  if (!LIST) {
    let found = [];
    try {
      const j = JSON.parse(await fetchText(`https://generativelanguage.googleapis.com/v1beta/models?pageSize=200&key=${key}`, { timeout: 30000 }, 1));
      found = (j.models || []).filter((m) => (m.supportedGenerationMethods || []).includes('generateContent'))
        .map((m) => m.name.replace(/^models\//, '')).filter((n) => /^gemini-\d+(\.\d+)?-flash(-lite)?$/.test(n))
        .sort((a, b) => parseFloat(b.split('-')[1]) - parseFloat(a.split('-')[1]) || a.length - b.length);
    } catch { /* không lấy được danh sách → dùng danh sách dự phòng */ }
    LIST = [...new Set([process.env.AI_MODEL, ...found.slice(0, 4), ...FALLBACK].filter(Boolean))];
  }
  return GOOD ? [GOOD, ...LIST.filter((m) => m !== GOOD)] : LIST;
}
export const aiModelList = () => LIST;
const MAX_CALLS = Number(process.env.AI_MAX_CALLS || 40); // giới hạn số lần gọi mỗi lần chạy

function hide(msg) {
  let s = String(msg || '');
  for (const k of [process.env.GEMINI_API_KEY, process.env.ANTHROPIC_API_KEY]) if (k) s = s.split(k).join('***');
  return s.slice(0, 300);
}

// Trả { text, provider, model } hoặc ném lỗi
export async function askAI(prompt, { json = false, maxTokens = 3000, images = [] } = {}) {
  if (!aiEnabled()) return null;
  if (calls >= MAX_CALLS) throw new Error('đã hết lượt gọi AI cho lần chạy này');
  calls++;
  const anth = process.env.ANTHROPIC_API_KEY, gem = process.env.GEMINI_API_KEY;
  try {
    if (anth) {
      const model = process.env.AI_MODEL || 'claude-sonnet-5-5';
      const j = JSON.parse(await fetchText('https://api.anthropic.com/v1/messages', {
        method: 'POST', timeout: 180000, headers: { 'x-api-key': anth, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
        body: JSON.stringify({ model, max_tokens: maxTokens, messages: [{ role: 'user', content: [...images.flatMap((x) => [{ type: 'text', text: x.label || 'Ảnh' }, { type: 'image', source: { type: 'base64', media_type: x.mime, data: x.data } }]), { type: 'text', text: json ? `${prompt}\n\nChỉ trả về JSON hợp lệ, không giải thích thêm.` : prompt }] }] }),
      }, 2));
      return { provider: 'Anthropic', model, text: (j.content || []).map((c) => c.text || '').join('') };
    }
    // Model Gemini thay đổi liên tục (2.5 Flash đã khoá với tài khoản mới) → hỏi API danh sách model đang có rồi chọn bản Flash mới nhất.
    const models = await geminiModels(gem);
    const body = { contents: [{ parts: [...images.flatMap((x) => [{ text: x.label || 'Ảnh' }, { inlineData: { mimeType: x.mime, data: x.data } }]), { text: prompt }] }], generationConfig: { maxOutputTokens: Math.max(maxTokens, 8192), ...(json ? { responseMimeType: 'application/json' } : {}) } };
    const errs = [];
    for (const model of models) {
      if (DEAD.has(model)) continue;
      for (const wait of [0, 20000, 60000]) {
        if (wait) await new Promise((r) => setTimeout(r, wait));
        try {
          // Gemini 3.x mặc định "suy nghĩ" khá nhiều, ăn hết token trả lời → hạ mức suy nghĩ
          const b2 = /gemini-3/.test(model) && !NO_THINK_CFG.has(model) ? { ...body, generationConfig: { ...body.generationConfig, thinkingConfig: { thinkingLevel: 'low' } } } : body;
          const j = JSON.parse(await fetchText(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${gem}`, {
            method: 'POST', timeout: 180000, headers: { 'content-type': 'application/json' }, body: JSON.stringify(b2),
          }, 1));
          const text = (j.candidates?.[0]?.content?.parts || []).filter((p) => !p.thought).map((p) => p.text || '').join('');
          if (!text) throw new Error(`HTTP 200 trả về rỗng (${j.candidates?.[0]?.finishReason || 'không rõ lý do'})`);
          GOOD = model;
          return { provider: 'Google Gemini', model, text };
        } catch (e) {
          const m = hide(e.message);
          if (/HTTP 400/.test(m) && /thinking/i.test(m) && !NO_THINK_CFG.has(model)) { NO_THINK_CFG.add(model); continue; }
          errs.push(`${model}: ${m.replace(/https:\/\/\S+/, '').slice(0, 160)}`);
          if (/HTTP (404|403|400)/.test(m)) { DEAD.add(model); break; } // model không có / không được dùng → bỏ qua trong cả lần chạy
          if (!/HTTP (503|429|500)|rỗng/.test(m)) break;
        }
      }
    }
    // báo lỗi của TẤT CẢ model đã thử (trước đây chỉ thấy lỗi của model cuối nên khó biết nguyên nhân thật)
    throw new Error(errs.length ? errs.join(' | ') : 'không có model Gemini nào dùng được');
  } catch (e) {
    throw new Error(hide(e.message));
  }
}

function parseJSON(text) {
  const t = text.trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
  const start = t.search(/[[{]/);
  const end = Math.max(t.lastIndexOf('}'), t.lastIndexOf(']'));
  return JSON.parse(t.slice(start, end + 1));
}

export async function askJSON(prompt, opts) {
  // thỉnh thoảng AI trả JSON viết sai cú pháp: hỏi lại một lần rồi mới báo lỗi
  for (let tries = 0; ; tries++) {
    const r = await askAI(prompt, { ...opts, json: true });
    if (!r) return null;
    try { return { ...r, data: parseJSON(r.text) }; } catch (e) { if (tries) throw e; }
  }
}
export const aiError = (e) => hide(e?.message || e);
