// Free Supabase projects pause after about a week without activity. Vercel
// calls this once a day (see "crons" in vercel.json), for as long as the site
// is deployed. It updates one timestamp, at most once an hour, so it's harmless
// if anyone else calls it.
export async function GET() {
  const headers = { 'Cache-Control': 'no-store' };
  try {
    const res = await fetch(`${process.env.VITE_SUPABASE_URL}/rest/v1/rpc/keep_awake`, {
      method: 'POST',
      headers: { apikey: process.env.VITE_SUPABASE_ANON_KEY, 'Content-Type': 'application/json' },
      body: '{}',
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return Response.json({ ok: true, lastSeen: await res.json() }, { headers });
  } catch (err) {
    console.error('keep-awake failed:', err);
    return Response.json({ ok: false }, { status: 502, headers });
  }
}
