const express = require('express');
const { getCollection } = require('../db');

const router = express.Router({ mergeParams: true });

// GET /:env/player/:auth — Get a single player's statistics
router.get('/player/:auth', async (req, res) => {
  const { env, auth } = req.params;

  if (!auth) {
    return res.status(400).json({ error: '/:auth parameter required' });
  }

  try {
    const collection = await getCollection(env);
    const player = await collection.findOne({ _id: auth });

    if (!player) {
      return res.status(404).json({ error: 'Player not found' });
    }

    return res.json({ data: player });
  } catch (err) {
    console.error('GET /player/:auth', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
