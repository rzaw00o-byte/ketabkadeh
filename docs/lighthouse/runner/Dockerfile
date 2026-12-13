FROM node:22-bookworm
RUN apt-get update \
    && apt-get install -y --no-install-recommends chromium \
    && rm -rf /var/lib/apt/lists/* \
    && npm install -g lighthouse@13.8.0
ENV CHROME_PATH=/usr/bin/chromium
WORKDIR /audit
