FROM node:22-alpine
WORKDIR /usr/src/szeyap-discord-bot
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY . .
# The database file. Mount a volume here to keep it between deploys
ENV DB_PATH=/data/bot.db
RUN mkdir /data && chown node /data
USER node
# Runs node directly so that it is told when the container is stopping
CMD ["node", "src/index.js"]
