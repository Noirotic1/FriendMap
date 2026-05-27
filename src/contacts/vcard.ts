import type { Contact } from '../lib/types';

export function parseVcard(text: string): Contact[] {
  const blocks = text.split(/BEGIN:VCARD/i).slice(1);
  const results: Contact[] = [];
  for (const block of blocks) {
    const body = block.split(/END:VCARD/i)[0];
    const lines = body.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const props: Record<string, string> = {};
    for (const line of lines) {
      const colon = line.indexOf(':');
      if (colon < 0) continue;
      const head = line.slice(0, colon);
      const val = line.slice(colon + 1);
      const key = head.split(';')[0].toUpperCase();
      if (!(key in props)) props[key] = val;
    }
    const name = props.FN;
    if (!name) continue;
    const phone = props.TEL;
    const email = props.EMAIL;
    const adrParts = props.ADR ? props.ADR.split(';') : [];
    const address = adrParts.length >= 7
      ? [adrParts[2], adrParts[3], adrParts[4], adrParts[5]].filter(Boolean).join(', ').trim()
      : undefined;

    results.push({
      id: hashId(name, phone),
      name,
      phone,
      email,
      address: address || undefined,
      source: 'vcard',
    });
  }
  return results;
}

function hashId(name: string, phone?: string): string {
  const s = `${name}|${phone ?? ''}`;
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h) ^ s.charCodeAt(i);
  return `vc_${(h >>> 0).toString(36)}`;
}
