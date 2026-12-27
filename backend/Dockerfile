FROM node:22-alpine

WORKDIR /app

COPY backend/package*.json ./backend/
RUN cd backend && npm ci --omit=dev

COPY backend ./backend
COPY twiggy_genie_v1 ./twiggy_genie_v1

WORKDIR /app/backend

EXPOSE 5000 5001

CMD ["node", "src/server.js"]
