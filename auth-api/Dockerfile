# SupportFlow · auth-api
FROM node:18-alpine AS base

WORKDIR /usr/src/app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY src ./src

ENV NODE_ENV=production
EXPOSE 4001

CMD ["node", "src/server.js"]
