// Serverless-функция для Vercel: /api/progress
// Хранит прогресс 60-дневного трекера через ту же базу Vercel KV (Upstash),
// что уже подключена к проекту pantry-tracker — просто под другим ключом.

const KEY = 'learning-tracker-progress';

export default async function handler(req, res) {
  const KV_URL = process.env.KV_REST_API_URL;
  const KV_TOKEN = process.env.KV_REST_API_TOKEN;

  if (!KV_URL || !KV_TOKEN) {
    console.error('Отсутствуют KV_REST_API_URL или KV_REST_API_TOKEN');
    return res.status(500).json({ error: 'Storage not configured' });
  }

  if (req.method === 'GET') {
    try {
      const kvRes = await fetch(`${KV_URL}/get/${KEY}`, {
        headers: { Authorization: `Bearer ${KV_TOKEN}` },
      });
      const data = await kvRes.json();
      const completed = data.result ? JSON.parse(data.result) : {};
      return res.status(200).json({ completed });
    } catch (err) {
      console.error('Ошибка чтения из KV:', err);
      return res.status(500).json({ error: 'Read failed' });
    }
  }

  if (req.method === 'POST') {
    try {
      const { completed } = req.body || {};
      if (typeof completed !== 'object' || completed === null) {
        return res.status(400).json({ error: 'Field "completed" must be an object' });
      }

      const kvRes = await fetch(`${KV_URL}/set/${KEY}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${KV_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(completed),
      });

      const data = await kvRes.json();
      if (data.error) {
        console.error('Ошибка записи в KV:', data.error);
        return res.status(500).json({ error: 'Write failed' });
      }

      return res.status(200).json({ success: true });
    } catch (err) {
      console.error('Ошибка записи в KV:', err);
      return res.status(500).json({ error: 'Write failed' });
    }
  }

  res.setHeader('Allow', ['GET', 'POST']);
  return res.status(405).json({ error: 'Method not allowed' });
}
