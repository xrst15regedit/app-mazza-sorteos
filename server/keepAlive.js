/**
 * Keeps the Render Web Service warm and active 24/7 by sending periodic
 * external HTTPS health checks through Render's public edge URL.
 */
export function startKeepAlive(port) {
  const externalUrl =
    process.env.RENDER_EXTERNAL_URL ||
    process.env.PUBLIC_APP_URL ||
    (process.env.NODE_ENV === 'production' ? 'https://app-mazza-sorteos.onrender.com' : '');

  if (!externalUrl) {
    return;
  }

  const pingUrl = `${externalUrl.replace(/\/$/, '')}/api/health?keepalive=1`;
  // Ping every 8 minutes (Render's free idle timeout is 15 minutes)
  const INTERVAL_MS = 8 * 60 * 1000;

  const timer = setInterval(async () => {
    try {
      const res = await fetch(pingUrl, {
        method: 'GET',
        headers: { 'User-Agent': 'MazzaSorteos-KeepAlive/2.1' },
      });
      if (!res.ok) {
        console.warn(`[KeepAlive] Ping devolvió estado ${res.status} (${port})`);
      }
    } catch (err) {
      console.warn('[KeepAlive] Error en auto-ping:', err?.message || err);
    }
  }, INTERVAL_MS);

  if (typeof timer.unref === 'function') {
    timer.unref();
  }

  console.log(`[KeepAlive] Auto-ping 24/7 activado cada 8 min hacia ${pingUrl}`);
}
