FROM node:22-bookworm-slim AS node
WORKDIR /lab
COPY package*.json ./
RUN npm ci --no-audit --no-fund

FROM python:3.13-slim-bookworm
WORKDIR /lab
RUN apt-get update && apt-get install -y --no-install-recommends libgomp1 libstdc++6 && rm -rf /var/lib/apt/lists/*
COPY --from=node /usr/local/bin/node /usr/local/bin/node
COPY --from=node /lab/node_modules /lab/node_modules
COPY backend/requirements.txt backend/
RUN pip install --no-cache-dir -r backend/requirements.txt
COPY backend/ backend/
COPY scripts/ scripts/
COPY core/ core/
COPY package.json tsconfig.json ./
RUN useradd --create-home lab
USER lab
CMD ["python","-m","uvicorn","backend.api:app","--host","0.0.0.0","--port","8000"]
