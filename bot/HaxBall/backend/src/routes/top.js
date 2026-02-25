const express = require('express');
const { getCollection } = require('../db');

const router = express.Router({ mergeParams: true });

// GET /:env/top — Get top players sorted by a stat field
router.get('/top', async (req, res) => {
  const { env } = req.params;
  const sortParam = req.query.sort || 'elo,score';
  const limit = Math.min(Math.max(parseInt(req.query.limit) || 10, 1), 100); // 1-100, default 10

  // Build sort object from comma-separated fields (all descending)
  const sortFields = sortParam.split(',').map(s => s.trim()).filter(Boolean);
  const sort = {};

  for (const field of sortFields) {
    sort[field] = -1; // descending
  }

  try {
    const collection = await getCollection(env);

    const players = await collection
      .find({ games: { $gt: 0 } })
      .sort(sort)
      .limit(limit)
      .project({ _id: 0 })
      .toArray();

    return res.json({
      data: {
        top: players.length,
        sort: sortParam,
        players,
      },
    });
  } catch (err) {
    console.error('GET /top', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
