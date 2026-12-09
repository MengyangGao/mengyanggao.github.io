export function resolveSite(site?: URL) {
  if (!site) throw new Error('Astro site origin is required');
  return site;
}
