const express = require('express');
const { getCollection } = require('../db');

const BASE_ELO = parseInt(process.env.BASE_ELO) || 500;

const router = express.Router({ mergeParams: true });

const ERRORS = {
  invalidBody: 'invalid body, it must be an object mapping auth keys to statistic values: { auth: { stats fields } }',
};

// POST /:env/players/statistics — Create/update statistics for multiple players
router.post('/players/statistics', async (req, res) => {
  const { env } = req.params;
  const body = req.body;

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return res.status(400).json({
      error: ERRORS.invalidBody,
    });
  }

  // Detect body format
  let incData, setData;

  if (body.inc || body.set) {
    // Format 2: { set: { auth: { field: value } }, inc: { auth: { stat: value } } }
    incData = body.inc || {};
    setData = body.set || {};
  } else {
    // Format 1: { auth: { stat: value } } — all values are increments
    incData = body;
    setData = {};
  }

  if (typeof incData !== 'object' || typeof setData !== 'object') {
    return res.status(400).json({
      error: ERRORS.invalidBody,
    });
  }

  // Collect all unique player auths
  const allAuths = new Set([...Object.keys(incData), ...Object.keys(setData)]);

  if (allAuths.size === 0) {
    return res.status(400).json({
      error: ERRORS.invalidBody,
    });
  }

  try {
    const collection = await getCollection(env);
    const result = {};
    const now = Date.now();

    for (const playerAuth of allAuths) {
      const inc = { ...(incData[playerAuth] || {}) };
      const set = { ...(setData[playerAuth] || {}) };

      // Use aggregation pipeline update to avoid $inc/$setOnInsert conflicts
      // on the same field (e.g. elo). Pipeline runs as a single atomic operation.
      const setStage = { ...set, updatedAt: now };

      // createdAt: keep existing or set to now (new player)
      setStage.createdAt = { $ifNull: ['$createdAt', now] };

      // For each $inc field: use $ifNull to default to 0 (or BASE_ELO for elo)
      // so new players get correct starting values
      for (const [field, value] of Object.entries(inc)) {
        const defaultValue = field === 'elo' ? BASE_ELO : 0;
        setStage[field] = { $add: [{ $ifNull: [`$${field}`, defaultValue] }, value] };
      }

      // If elo is not incremented and not set, ensure new players get BASE_ELO
      if (!inc.hasOwnProperty('elo') && !set.hasOwnProperty('elo')) {
        setStage.elo = { $ifNull: ['$elo', BASE_ELO] };
      }

      const updated = await collection.findOneAndUpdate(
        { _id: playerAuth },
        [{ $set: setStage }],
        { upsert: true, returnDocument: 'after' }
      );

      const player = updated;
      const inserted = player.createdAt === now;

      result[playerAuth] = {
        inserted,
        updated: !inserted,
        player,
      };
    }

    return res.json({ data: result });
  } catch (err) {
    console.error('POST /players/statistics', err);
    return res.status(422).json({ error: err.message });
  }
});

module.exports = router;
