import { portraitRequest, portraitStore, readSlots } from '../lib/portraits.mjs';

const headers = { 'Cache-Control': 'no-store' };

export default async (request) => {
  if (request.method !== 'GET') return new Response(null, { status: 405, headers });
  const query = new URL(request.url).searchParams;
  const portrait = portraitRequest(query.get('name'), query.get('id'));
  if (!portrait) return new Response(null, { status: 400, headers });

  const store = portraitStore();
  const slots = await readSlots(store, portrait.keys);
  const owned = slots.findIndex((slot) => slot?.metadata.id === portrait.id);
  const ready = slots.every((slot) => slot?.metadata.state === 'ready');
  const index = owned !== -1 ? owned : ready ? parseInt(portrait.id.slice(0, 8), 16) % slots.length : -1;
  const state = slots[index]?.metadata.state;

  if (state === 'ready') {
    const image = await store.get(portrait.keys[index], { type: 'arrayBuffer' });
    return new Response(image, { headers: { ...headers, 'Content-Type': 'image/webp' } });
  }
  const status = state === 'failed' || !process.env.OPENAI_API_KEY ? 503 : 202;
  return new Response(null, { status, headers });
};
