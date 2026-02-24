const express = require('express');
const auth = require('../src/auth');
const { COLLECTIONS } = require('../src/db');
const playerRouter = require('../src/routes/player');
const statisticsRouter = require('../src/routes/statistics');
const topRouter = require('../src/routes/top');

const app = express();

app.use(express.json());
app.use(auth);

// Validate :env parameter (must be 'live' or 'test')
const validEnvs = new Set(Object.keys(COLLECTIONS));

app.use('/api/:env', (req, res, next) => {
  if (!validEnvs.has(req.params.env)) {
    return res.status(400).json({
      error: `Invalid environment: '${req.params.env}'. Must be one of: ${[...validEnvs].join(', ')}`,
    });
  }
  next();
});

// Mount route handlers under /api/:env/
app.use('/api/:env', playerRouter);
app.use('/api/:env', statisticsRouter);
app.use('/api/:env', topRouter);

// Local development server
if (process.env.NODE_ENV !== 'production' && !process.env.VERCEL) {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => {
    console.log(`HaxBilliards API listening on http://localhost:${PORT}`);
  });
}

module.exports = app;
