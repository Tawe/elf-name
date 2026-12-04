import { generatePortrait, portraitRequest, portraitStore, readSlots } from '../lib/portraits.mjs';

export const config = { background: true };
const leaseMs = 180_000;

export default async (request) => {
  if (request.method !== 'POST' || !process.env.OPENAI_API_KEY) return;
  const body = await request.json().catch(() => null);
  const portrait = portraitRequest(body?.name, body?.id);
  if (!portrait) return;

  const store = portraitStore();
  const { keys, id } = portrait;
  // Re-read after a contested reservation so a retried invocation sees its own slot.
  for (let attempt = 0; attempt < keys.length; attempt += 1) {
    const slots = await readSlots(store, keys);
    if (slots.some((slot) => slot?.metadata.id === id)) return;

    const index = slots.findIndex((slot) => !slot || slot.metadata.state === 'failed' ||
      (slot.metadata.state === 'pending' && slot.metadata.expiresAt <= Date.now()));
    if (index === -1) return;

    const previous = slots[index];
    const key = keys[index];
    const reservation = await store.set(key, id, {
      ...(previous ? { onlyIfMatch: previous.etag } : { onlyIfNew: true }),
      metadata: { state: 'pending', id, expiresAt: Date.now() + leaseMs },
    });
    if (!reservation.modified) continue;

    try {
      const image = await generatePortrait(portrait, index);
      await store.set(key, new Blob([image]), {
        onlyIfMatch: reservation.etag,
        metadata: { state: 'ready', id },
      });
    } catch (error) {
      console.error('Elf portrait generation failed:', error.message);
      await store.set(key, id, {
        onlyIfMatch: reservation.etag,
        metadata: { state: 'failed', id },
      });
    }
    return;
  }
};
