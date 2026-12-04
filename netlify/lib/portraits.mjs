import { getStore } from '@netlify/blobs';
import { createHash } from 'node:crypto';
import catalog from '../../src/elfNames.json' with { type: 'json' };

const variants = [
  'Use a round face, short textured hair, and a pine-green workshop coat.',
  'Use an angular face, long swept-back hair, and a cranberry-red workshop vest.',
  'Use a broad face, wavy shoulder-length hair, and a warm gold scarf.',
];
const validNames = new Map();
for (const { names: firstNames } of catalog.letters) {
  for (const { names: surnames } of catalog.months) {
    for (const firstName of firstNames) {
      for (const surname of surnames) {
        validNames.set(`${firstName} ${surname}`, { firstName, surname });
      }
    }
  }
}

export function portraitRequest(name, id) {
  const parts = validNames.get(name);
  if (!parts || typeof id !== 'string' || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) {
    return null;
  }
  const prefix = createHash('sha256').update(name).digest('hex');
  return { ...parts, id, keys: variants.map((_, slot) => `${prefix}/${slot}`) };
}

export function portraitStore() {
  return getStore({ name: 'elf-portraits', consistency: 'strong' });
}

export function readSlots(store, keys) {
  return Promise.all(keys.map((key) => store.getMetadata(key)));
}

export async function generatePortrait({ firstName, surname }, variant) {
  const prompt = [
    'Create a square illustrated staff portrait for a North Pole Workshop employee card.',
    `Elf first name: "${firstName}". Elf surname: "${surname}".`,
    'Use the first name as a clue to the elf’s expression or personality and the surname as a clue to one signature prop or outfit detail. Make both clues recognizable at badge size. If a name has no obvious meaning, use its sound or mood as inspiration.',
    'Give the elf an exaggerated, readable expression and one playfully oversized prop inspired by their name. Make it feel like a funny staff photo from the North Pole Workshop, with a single clear visual joke.',
    'Vary skin tone, facial features, hairstyle, and gender presentation across the cast. Avoid using personality traits, props, or workshop jobs as gender cues.',
    variants[variant],
    'Frame one elf from the chest up, centered, with the full head and pointed ears visible. Keep the face unobstructed. Place the signature prop beside the face or at shoulder height.',
    'Use warm, hand-painted storybook illustration with soft shading, clear silhouettes, and a lightly textured cream background. Use pine green, cranberry red, and warm gold as accent colors.',
    'Return only the portrait artwork. Omit lettering, numbers, logos, borders, and card layouts.',
  ].join('\n');

  const response = await fetch('https://api.openai.com/v1/images/generations', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: process.env.OPENAI_IMAGE_MODEL || 'gpt-image-2.5-flare',
      prompt,
      size: '1024x1024',
      quality: 'low',
      output_format: 'webp',
      output_compression: 75,
    }),
    signal: AbortSignal.timeout(150_000),
  });
  if (!response.ok) {
    const { error } = await response.json().catch(() => ({}));
    const code = error?.code;
    const reason = typeof code === 'string' && /^[a-z_]+$/.test(code) ? ` (${code})` : '';
    throw new Error(`Image generation returned HTTP ${response.status}${reason}`);
  }
  const { data } = await response.json();
  if (!data?.[0]?.b64_json) throw new Error('Image generation returned no portrait');
  return Buffer.from(data[0].b64_json, 'base64');
}
