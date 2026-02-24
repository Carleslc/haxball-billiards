const { MongoClient } = require('mongodb');

const MONGODB_URI = process.env.MONGODB_URI;
const DB_NAME = 'haxbilliards';

const COLLECTIONS = {
  live: 'players',
  test: 'players_test',
};

let cachedClient = null;

async function getClient() {
  if (cachedClient) {
    return cachedClient;
  }

  if (!MONGODB_URI) {
    throw new Error('MONGODB_URI environment variable is not set');
  }

  const client = new MongoClient(MONGODB_URI);
  await client.connect();
  cachedClient = client;
  return client;
}

async function getCollection(env) {
  const collectionName = COLLECTIONS[env];

  if (!collectionName) {
    throw new Error(`Invalid environment: ${env}. Must be 'live' or 'test'.`);
  }

  const client = await getClient();
  return client.db(DB_NAME).collection(collectionName);
}

module.exports = { getCollection, COLLECTIONS };
