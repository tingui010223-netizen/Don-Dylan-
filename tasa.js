// Mini servidor: pide la tasa a elTOQUE con el token guardado en Vercel
// y devuelve solo el número del USD. El token NUNCA sale de aquí.
module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
  if (req.method === 'OPTIONS') { res.status(204).end(); return; }
  const token = process.env.ELTOQUE_TOKEN;
  if (!token) { res.status(500).json({ error: 'Falta ELTOQUE_TOKEN en Vercel' }); return; }
  const fmt = (d) => d.toLocaleString('sv-SE', { timeZone: 'America/Havana' });
  const now = new Date();
  const from = new Date(now.getTime() - 20 * 3600 * 1000);
  const url = 'https://tasas.eltoque.com/v1/trmi?date_from=' + encodeURIComponent(fmt(from)) +
              '&date_to=' + encodeURIComponent(fmt(now));
  try {
    const r = await fetch(url, { headers: { Accept: 'application/json', Authorization: 'Bearer ' + token } });
    if (!r.ok) {
      const code = (r.status === 401 || r.status === 403) ? 401 : (r.status === 429 ? 429 : 502);
      res.status(code).json({ error: 'elTOQUE respondio ' + r.status });
      return;
    }
    const data = await r.json();
    const usd = Number(data && data.tasas && data.tasas.USD);
    if (!(usd > 0)) { res.status(502).json({ error: 'elTOQUE no trajo la tasa USD' }); return; }
    res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');
    res.status(200).json({ usd });
  } catch (e) {
    res.status(502).json({ error: 'No se pudo conectar con elTOQUE' });
  }
};
