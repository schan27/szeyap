# Szeyap Discord Bot

A Discord bot for searching the Taishanese dictionaries. All dictionary and penyim data comes from [`szeyap-api`](../szeyap-api). A SQLite database file stores each server's prefix and daily growth, and each user's saved preferences.

| Command | What it does |
| --- | --- |
| `/search` | Searches Stephen Li's dictionary, then Gene Chin's, by English, Chinese or penyim |
| `/sl`, `/gc` | Searches only Stephen Li's or Gene Chin's dictionary |
| `/convert` | Converts Chinese characters or penyim to any of the five romanization systems, e.g. `你好`, `gps heu55` or `wps to gps heu32` |
| `/preferences` | Saves the romanization system you want to see, and whether to display penyim without brackets (`nei33` instead of `n(e)i33`) |
| `/feedback` | Sends a message to the bot's feedback channel |
| `/website`, `/youtube`, `/linktree`, `/github` | Posts one of our links |
| `/growth` | Shows how many members joined and left the server (admins only) |
| `/setprefix` | Changes the server's prefix for text commands (admins only) |
| `/help` | Shows the help pages |

Every command also works as a text command, such as `+search cat`. The feedback channel and links are set in `src/config/config.json`.

Gene Chin's and Jade Wu's romanizations are shown as GPS and WPS, which are set by `romanLabels` in `src/config/config.json`. The API and the database still call them `GC` and `JW`.

### Adding a command
Add a file to `src/commands`. It is registered and listed in `/help` automatically. It exports:
- `data`: the name, description and options
- `execute(interaction)`: runs the command. Text commands are made to look like slash commands first, so it only needs to be written once.
- `parse(text)`: turns the text after `+command` into options, e.g. `{ phrase: text }`

## Setup
1. `cd szeyap-discord-bot`
2. `cp src/.env.example src/.env` and fill it in. The comments in the file explain each value.

In the [Discord developer portal](https://discord.com/developers/applications), turn on **Server Members Intent** and **Message Content Intent** under **Bot**. The bot can't log in without the first one.

In the [Discord developer portal](https://discord.com/developers/applications), turn on **Server Members Intent** and **Message Content Intent** under **Bot**. The bot can't log in without the first one, or read text commands without the second.

Starting the bot also registers its slash commands: on every server if `DEV_STAGE=production`, otherwise only on the test server set as `guildId` in `src/config/config.json`.

### Running with Docker
From the top level of the repository, start the API and bot:
```
docker compose --env-file szeyap-discord-bot/src/.env --profile with-discord up --build
```
Add `-f docker-compose.dev.yml` after `docker compose` to restart the bot when a file in `src` changes. The database is kept in the `szeyap-discord-data` volume.

### Running without Docker
1. Prerequisites: Node.js 18.11 or newer, and `szeyap-api` running (see the [main README](../README.md))
2. `npm ci`
3. `npm start`, or `npm run dev` to restart when a file changes

## Deploying to Railway
The bot runs as its own service next to the API and web client, and keeps its database file on a volume. `railway.json` has the build and restart settings.

1. **Discord:** use a different Discord application for development than for production. Two running copies with the same token both reply to every text command. Turn on both intents (see [Setup](#setup)) for the production one.
2. **Bot:** add an empty service, then connect this repository to it with these settings before the first deploy:
   - Root directory: `/szeyap-discord-bot`
   - Config file: `/szeyap-discord-bot/railway.json`
   - Branch: `main`
   - No public domain
3. **Volume:** attach a volume to the bot, mounted at `/data`, and turn on backups. Without it, every deploy erases the database.
4. **Variables:** set these on the bot. The last one lets it write to the volume, which Railway mounts as root:
   ```
   TOKEN=<production bot token>
   DEV_STAGE=production
   SZEYAP_API_URL=https://szeyap-backend-production.up.railway.app
   RAILWAY_RUN_UID=0
   ```
5. Deploy. The logs should show `Successfully registered commands globally.`
6. In Discord, try `/search`, `/preferences`, `/feedback` and `/growth`. Then redeploy and check that your preference was kept. To undo a bad deploy, roll back from the service's deployments page.

Keep the bot at one replica, because a second one would reply twice. The bot is offline for a moment during each deploy. After the first deploy, it only redeploys when files in `szeyap-discord-bot` change.

## Server growth
`/growth` reads from the `ServerGrowth` table, which has each server's joins, leaves and member count for each day (UTC). It doesn't store who joined or left. Joins and leaves while the bot is off aren't counted, but the member count is corrected when it starts again.

## Tests
`npm test` runs against a mock API, so it needs no token, database or network access.
