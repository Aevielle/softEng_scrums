// APP_URL wins, except on a real deployment where it still says localhost (a common slip when .env.local is
// copied into the Vercel settings): then reset links would point at the developer's own computer.
const isLocalUrl = (u: string) => /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0)(:|\/|$)/i.test(u);

export function configuredAppUrl(): string {
  const url = (process.env.APP_URL ?? '').trim().replace(/^["']|["']$/g, '').replace(/\/$/, '');
  if (!url) return '';
  if (process.env.NODE_ENV === 'production' && isLocalUrl(url)) {
    console.warn('[origin] APP_URL is', url, 'but this is a production build; using the request host instead.');
    return '';
  }
  return url;
}

export function siteOrigin(req: Request) {
  const configured = configuredAppUrl();
  if (configured) return configured;

  const h = req.headers;
  const host = (h.get('x-forwarded-host') ?? h.get('host') ?? 'localhost:3000').split(',')[0].trim();
  const proto = (h.get('x-forwarded-proto') ?? (host.startsWith('localhost') ? 'http' : 'https')).split(',')[0].trim();
  return `${proto}://${host}`;
}
