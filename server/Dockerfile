FROM node:22-alpine AS frontend

WORKDIR /app/client

COPY ./client/package*json ./

RUN npm install

COPY client ./

RUN npm run build

RUN rm -rf node_modules src public

FROM node:22-alpine 

WORKDIR /app/server

COPY ./server/package*.json ./

RUN npm ci --omit=dev

COPY server ./

WORKDIR /app/client

COPY --from=frontend /app/client/dist ./dist

WORKDIR /app/server

CMD ["node", "src/server.js"]