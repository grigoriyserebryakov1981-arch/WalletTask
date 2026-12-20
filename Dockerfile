FROM node:24-alpine AS build
WORKDIR /app
COPY . .
RUN npm ci && npm run lint && npm run build

FROM node:24-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN npm ci --omit=dev --ignore-scripts
COPY --from=build /app/dist ./dist
COPY --from=build /app/src/generated ./src/generated
COPY --from=build /app/test ./test
EXPOSE 3000
CMD ["node", "dist/main.js"]
