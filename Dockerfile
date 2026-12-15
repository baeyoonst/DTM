FROM node:22-alpine AS web
WORKDIR /build
COPY package.json package-lock.json ./
RUN npm ci
COPY index.html vite.config.ts tsconfig.json ./
COPY public ./public
COPY src ./src
RUN npm run build

FROM python:3.12-slim
WORKDIR /workspace
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY backend ./backend
COPY --from=web /build/dist ./dist
ENV DTM_DB_PATH=/workspace/data/app.db
VOLUME ["/workspace/data"]
EXPOSE 8000
CMD ["sh", "-c", "exec uvicorn backend.public_app:app --host 0.0.0.0 --port ${PORT:-8000}"]
