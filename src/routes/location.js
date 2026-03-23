const store = new Map();
module.exports = function(req, res) {
  res.setHeader('Access-Control-Allow-Origin','*');
  res.setHeader('Access-Control-Allow-Methods','GET,POST,OPTIONS');
  if (req.method==='OPTIONS') return res.status(200).end();
  const { id } = req.query;
  if (!id) return res.status(400).json({ error: 'Missing id' });
  if (req.method==='POST') {
    store.set(id, { ...req.body, updated: Date.now() });
    return res.json({ ok: true });
  }
  if (req.method==='GET') {
    const data = store.get(id);
    if (!data || Date.now()-data.updated > 600000) { store.delete(id); return res.status(404).json({ error: 'Not found' }); }
    return res.json(data);
  }
  res.status(405).json({ error: 'Method not allowed' });
};
