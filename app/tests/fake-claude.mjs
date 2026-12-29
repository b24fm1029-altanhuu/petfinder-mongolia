// Claude API-ийн оронд туршилтад хариулна: мөнгө зарцуулахгүй. Асуултад [402] гэх мэт бичвэл тэр алдааг буцаана.
import { createServer } from 'node:http';

const ERRORS = { 401: 'authentication_error', 402: 'billing_error', 429: 'rate_limit_error', 529: 'overloaded_error' };
export const seen = [];
export const fake = createServer((req, res) => {
  let body = '';
  req.on('data', (d) => { body += d; }).on('end', async () => {
    const ask = JSON.parse(body);
    seen.push(ask);
    const content = ask.messages.at(-1).content;
    const text = typeof content === 'string' ? content : content.at(-1).text;
    const status = Number(text.match(/\[(\d{3})\]/)?.[1]);
    if (status) {
      res.writeHead(status, { 'content-type': 'application/json' });
      return res.end(JSON.stringify({ type: 'error', error: { type: ERRORS[status], message: 'test' } }));
    }
    res.writeHead(200, { 'content-type': 'text/event-stream' });
    const send = (type, data) => res.write(`event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`);
    const refused = text.includes('[refusal]');
    send('message_start', { message: { id: 'msg_1', type: 'message', role: 'assistant', model: ask.model, content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 10, output_tokens: 1 } } });
    send('content_block_start', { index: 0, content_block: { type: 'thinking', thinking: '', signature: '' } });
    send('content_block_delta', { index: 0, delta: { type: 'signature_delta', signature: 'x' } });
    send('content_block_stop', { index: 0 });
    if (!refused) {
      send('content_block_start', { index: 1, content_block: { type: 'text', text: '' } });
      for (const part of ['Энэ бол ', 'туршилтын хариу. ', 'Санаа зовж ', 'байвал эмнэлэгт ', 'үзүүлээрэй. 🐶']) {
        await new Promise((r) => setTimeout(r, Number(process.env.FAKE_DELAY ?? 5)));
        send('content_block_delta', { index: 1, delta: { type: 'text_delta', text: part } });
        if (text.includes('[cut]')) return res.destroy();
      }
      send('content_block_stop', { index: 1 });
    }
    send('message_delta', { delta: { stop_reason: refused ? 'refusal' : 'end_turn', stop_sequence: null }, usage: { output_tokens: 20 } });
    send('message_stop', {});
    res.end();
  });
});
