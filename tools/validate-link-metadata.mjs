import { pathToFileURL } from 'node:url';
import { access, readFile } from 'node:fs/promises';
import path from 'node:path';
import { metadataSchema } from '../src/lib/metadata-schema.js';

export async function validateMetadata(cache, publicDir = 'public') {
  const valid = metadataSchema.parse(cache);
  await Promise.all(Object.values(valid).flatMap(Object.values).map(async ({ cover_local }) => {
    if (cover_local) await access(path.join(publicDir, cover_local));
  }));
  return valid;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await validateMetadata(JSON.parse(await readFile('src/data/link-metadata.json', 'utf8')));
  console.log('Metadata cache verified');
}
