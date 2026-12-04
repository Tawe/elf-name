const functions = '/.netlify/functions';

export async function loadElfPortrait(name, signal) {
  const id = crypto.randomUUID();
  const start = await fetch(`${functions}/generate-elf-portrait`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, id }),
    signal,
  });
  if (start.status !== 202) throw new Error('Portrait generation unavailable');

  const query = new URLSearchParams({ name, id });
  const deadline = Date.now() + 180_000;
  while (Date.now() < deadline && !signal.aborted) {
    const response = await fetch(`${functions}/elf-portrait?${query}`, { signal });
    if (response.status === 200 && response.headers.get('Content-Type')?.startsWith('image/')) {
      const url = URL.createObjectURL(await response.blob());
      try {
        const image = new Image();
        image.src = url;
        await image.decode();
        return image;
      } finally {
        URL.revokeObjectURL(url);
      }
    }
    if (response.status !== 202) break;
    await new Promise((resolve) => setTimeout(resolve, 3000));
  }
  throw new Error('Portrait unavailable');
}
