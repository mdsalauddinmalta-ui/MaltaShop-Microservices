FROM node:22-bookworm-slim AS deps
WORKDIR /app
COPY package.json .
RUN npm install --omit=dev
FROM node:22-bookworm-slim
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY app.js .
USER node
CMD ["node", "app.js"]
