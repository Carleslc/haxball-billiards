# HaxBilliards API

[![ko-fi](https://www.ko-fi.com/img/githubbutton_sm.svg)](https://ko-fi.com/carleslc)

Backend API for HaxBilliards player statistics.

Built with Node.js + Express, deployed on [Vercel](https://vercel.com/).

Database is a NoSQL Database hosted in [MongoDB Atlas](https://www.mongodb.com/atlas/database).

## Setup

### MongoDB Atlas

1. Create a free [MongoDB Atlas](https://www.mongodb.com/atlas/database) cluster (M0 free tier)
2. Create a database named `haxbilliards`
3. Create two collections: `players` (production) and `players_test` (testing)
4. Get the connection string (e.g. `mongodb+srv://user:password@cluster.mongodb.net/haxbilliards`)

### Environment Variables

Copy `.env.template` to `.env` and fill in the values:

- `MONGODB_URI` — the MongoDB Atlas connection string.
- `API_SECRET` — your API secret in `../.env` (you can generate it with your own strong password generator tool or generate it [here](https://www.grc.com/passwords.htm)).
- `BASE_ELO` — the starting value for the ELO score. Must be the same as in the `../src/settings.js` file `BASE_ELO` constant (`500` by default).

### Install

```sh
npm install
```

### Run locally

```sh
node api/index.js
```

Server starts at `http://localhost:3000`.

### Deploy to Vercel

```sh
npx vercel
```

Set the environment variables in the Vercel dashboard or via CLI:

```sh
npx vercel env add MONGODB_URI
npx vercel env add API_SECRET
npx vercel env add BASE_ELO
```

After deployment, copy the Vercel project URL (e.g. `https://haxbilliards-api.vercel.app`) and set it as `API_BASE_URL` in the bot's `../.env` file.

## API

### Environments

All endpoints use a path prefix to select the environment:

| Environment | Path prefix | Collection |
|-------------|-------------|------------|
| Production  | `/api/live/` | `players` |
| Testing     | `/api/test/` | `players_test` |

The frontend automatically selects the environment based on the `PRODUCTION` flag in `settings.js` (`live` for production builds, `test` for development builds).

### Authorization

In order to call the following endpoints you need to add these headers to the requests:

```json
{
  "Content-Type": "application/json",
  "Authorization": "Bearer $API_SECRET"
}
```

`$API_SECRET` is your generated API secret.

If the request is successful it returns `200 OK` with a `data` key in the body with the requested data.

If the request is not successful it returns an error status with an `error` key in the body with details of the error.

If the authorization header is not set or the API secret does not match then a `401 Unauthorized` error will be returned.

### Get player

Get a single player statistics from players collection.

#### Request

**`GET`** `/api/:env/player/PLAYER_AUTH`

Replace `:env` with `live` or `test` and `PLAYER_AUTH` with the player public auth.

Example: `/api/live/player/vI7tm0KUTB-rwz5nPorf47_ZTUarz8kX4EMC-a0RmbU`

#### Response

<details>
  <summary><code>200 OK</code></summary>

  Successful response.

  ```json
  {
    "data": {
      "_id": "vI7tm0KUTB-rwz5nPorf47_ZTUarz8kX4EMC-a0RmbU",
      "balls": 66,
      "blackBalls": 5,
      "createdAt": 1657237234024,
      "elo": 500,
      "fouls": 12,
      "games": 17,
      "gamesAbandoned": 1,
      "gamesFinished": 10,
      "misses": 5,
      "name": "kslar",
      "score": 170,
      "shots": 264,
      "timePlayed": 15688,
      "updatedAt": 1657345021073,
      "whiteBalls": 14,
      "wins": 13,
      "winsFinished": 7
    }
  }
  ```
</details>

<details>
  <summary><code>400 Bad Request</code></summary>

  If `PLAYER_AUTH` is not provided.

  ```json
  {
    "error": "/:auth parameter required"
  }
  ```
</details>

<details>
  <summary><code>404 Not Found</code></summary>

  If the player does not exist yet.

  ```json
  {
    "error": "Player not found"
  }
  ```
</details>

### Update players statistics

Create and increment statistics for several players.

#### Request

**`POST`** `/api/:env/players/statistics`

**Body**

Either an object with `PLAYER_AUTH` keys and some numeric statistic values to increment:

<details>
  <summary>Example</summary>

  ```json
  {
    "PLAYER_AUTH 1": {
      "balls": ...,
      "blackBalls": ...,
      "elo": ...,
      "fouls": ...,
      "games": ...,
      "gamesAbandoned": ...,
      "gamesFinished": ...,
      "misses": ...,
      "score": ...,
      "shots": ...,
      "timePlayed": ...,
      "whiteBalls": ...,
      "wins": ...,
      "winsFinished": ...
    },
    "PLAYER_AUTH 2": {
      ...
    }
  }
  ```
</details>

Or an object with `inc` key mapping to `PLAYER_AUTH` keys and statistics values to increment, and `set` key mapping to `PLAYER_AUTH` keys and user fields to set:

<details>
  <summary>Example with <code>inc</code> and <code>set</code></summary>

  ```json
  {
    "set": {
      "vI7tm0KUTB-rwz5nPorf47_ZTUarz8kX4EMC-a0RmbU": {
        "name": "kslar",
        "losses": 2,
        "precisionHit": 0.85,
        "precisionScore": 0.25,
        "winRate": 0.76,
        "winRateFinished": 0.7,
        "abandonRate": 0.06,
        "averageScore": 10
      }
    },
    "inc": {
      "vI7tm0KUTB-rwz5nPorf47_ZTUarz8kX4EMC-a0RmbU": {
        "shots": 21,
        "misses": 2,
        "fouls": 4,
        "games": 1,
        "gamesAbandoned": 0,
        "gamesFinished": 1,
        "wins": 0,
        "winsFinished": 0,
        "balls": 4,
        "whiteBalls": 1,
        "blackBalls": 0,
        "score": 5,
        "elo": 0,
        "timePlayed": 1275
      }
    }
  }
  ```
</details>

The `inc` values are **increments** (added to the current value). The `set` values **replace** the current value.

`updatedAt` is always set automatically. On new player creation, `createdAt` and default `elo` (BASE_ELO) are set automatically.

#### Response

<details>
  <summary><code>200 OK</code></summary>

  Successful response.

  `inserted` indicates if the player has been created with this request.

  `updated` indicates if the player already existed and has been updated with this request.

  ```json
  {
    "data": {
      "vI7tm0KUTB-rwz5nPorf47_ZTUarz8kX4EMC-a0RmbU": {
        "inserted": false,
        "updated": true,
        "player": {
          "_id": "vI7tm0KUTB-rwz5nPorf47_ZTUarz8kX4EMC-a0RmbU",
          "balls": 96,
          "blackBalls": 7,
          "createdAt": 1657237234024,
          "elo": 500,
          "fouls": 24,
          "games": 25,
          "gamesAbandoned": 1,
          "gamesFinished": 15,
          "misses": 16,
          "name": "kslar",
          "score": 239,
          "shots": 386,
          "timePlayed": 22758,
          "updatedAt": 1657420974048,
          "whiteBalls": 16,
          "wins": 18,
          "winsFinished": 9
        }
      }
    }
  }
  ```
</details>

<details>
  <summary><code>400 Bad Request</code></summary>

  When body is not the required type.

  ```json
  {
    "error": "invalid body, it must be an object mapping auth keys to statistic values: { auth: { stats fields } }"
  }
  ```
</details>

<details>
  <summary><code>422 Unprocessable Entity</code></summary>

  When some error occurs while processing the request.

  ```json
  {
    "error": "Cannot set default ELO for player PLAYER_AUTH"
  }
  ```
</details>

### Top players

Get the top players sorted by a statistic field.

#### Request

**`GET`** `/api/:env/top?sort=elo,score&limit=10`

**Query Parameters**

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `sort` | string | `elo,score` | Comma-separated statistic field names to sort by (descending) |
| `limit` | integer | `10` | Maximum number of players to return (1-100) |

Available sort fields: `elo`, `score`, `wins`, `games`, `balls`, `shots`, `timePlayed`, `gamesFinished`, `winsFinished`, `winRate`, `precisionHit`, `precisionScore`, etc.

#### Response

<details>
  <summary><code>200 OK</code></summary>

  Successful response.

  ```json
  {
    "data": {
      "top": 3,
      "sort": "elo,score",
      "players": [
        {
          "name": "kslar",
          "balls": 96,
          "blackBalls": 7,
          "elo": 550,
          "fouls": 24,
          "games": 25,
          "gamesAbandoned": 1,
          "gamesFinished": 15,
          "misses": 16,
          "score": 239,
          "shots": 386,
          "timePlayed": 22758,
          "whiteBalls": 16,
          "wins": 18,
          "winsFinished": 9,
          "winRate": 0.72,
          "precisionHit": 0.96,
          "precisionScore": 0.25,
          "losses": 6,
          "createdAt": 1657237234024,
          "updatedAt": 1657420974048
        },
        ...
      ]
    }
  }
  ```
</details>
