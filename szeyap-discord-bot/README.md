# Szeyap Discord Bot

A Discord bot for searching the Taishanese dictionaries. All dictionary and penyim data comes from [`szeyap-api`](../szeyap-api). MySQL only stores each server's prefix and each user's saved romanization.

| Command | What it does |
| --- | --- |
| `/search` | Searches Stephen Li's and Gene Chin's dictionaries by English, Chinese or penyim |
| `/penyim` | Converts penyim between the five romanization systems |
| `/change-romanization` | Saves the romanization system you want to see first |
| `/setprefix` | Changes the server's prefix for text commands (admins only) |
| `/help` | Shows the help pages |

## Setup
1. `cd szeyap-discord-bot`
2. `cp src/.env.example src/.env` and fill it in. The comments in the file explain each value.

Starting the bot also registers its slash commands: on every server if `DEV_STAGE=production`, otherwise only on the test server set as `guildId` in `src/config/config.json`.

### Running with Docker
From the top level of the repository, start the API, database and bot:
```
docker compose --env-file szeyap-discord-bot/src/.env --profile with-discord up --build
```
Add `-f docker-compose.dev.yml` after `docker compose` to restart the bot when a file in `src` changes. The database is created from `database/schema.sql` the first time it starts.

### Running without Docker
1. Prerequisites: Node.js 18.11 or newer, a MySQL database, and `szeyap-api` running (see the [main README](../README.md))
2. Create the tables: `mysql -u <DB_USER> -p <DB_NAME> < database/schema.sql`
3. `npm ci`
4. `npm start`, or `npm run dev` to restart when a file changes

## Tests
`npm test` runs against a mock API, so it needs no token, database or network access.
