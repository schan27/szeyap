FROM node:22-alpine
WORKDIR /usr/src/szeyap-discord-bot
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY . .
USER node
CMD ["npm", "start"]
