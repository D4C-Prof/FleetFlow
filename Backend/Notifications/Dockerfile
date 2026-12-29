FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

COPY src ./src

ENV PORT=8088
ENV HOST=0.0.0.0
EXPOSE 8088

CMD ["node", "src/server.js"]

