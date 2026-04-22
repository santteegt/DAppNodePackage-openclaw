# ================================
# Build image
# Build openclaw from source to avoid npm packaging gaps 
# (some dist files are not shipped).
# ================================
FROM node:22-bookworm AS openclaw-build

# Dependencies needed for openclaw build
RUN apt-get update \
  && DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends \
    git \
    ca-certificates \
    curl \
    python3 \
    make \
    g++ \
  && rm -rf /var/lib/apt/lists/*

# Install Bun (openclaw build uses it)
RUN curl -fsSL https://bun.sh/install | bash
ENV PATH="/root/.bun/bin:${PATH}"

RUN corepack enable

WORKDIR /openclaw

# Pin to a known-good ref (tag/branch)
# Using a released tag avoids build breakage when `main` temporarily references unpublished packages.
ARG UPSTREAM_VERSION
RUN git clone --depth 1 --branch "v${UPSTREAM_VERSION}" https://github.com/openclaw/openclaw.git .

# Patch: relax version requirements for packages that may reference unpublished versions.
# Apply to all extension package.json files to handle workspace protocol (workspace:*).
RUN set -eux; \
  find ./extensions -name 'package.json' -type f | while read -r f; do \
    sed -i -E 's/"openclaw"[[:space:]]*:[[:space:]]*">=[^"]+"/"openclaw": "*"/g' "$f"; \
    sed -i -E 's/"openclaw"[[:space:]]*:[[:space:]]*"workspace:[^"]+"/"openclaw": "*"/g' "$f"; \
  done

RUN pnpm install --no-frozen-lockfile
RUN pnpm build
ENV OPENCLAW_PREFER_PNPM=1
RUN pnpm ui:install && pnpm ui:build


# ================================
# Runtime image
# ================================
FROM node:22-bookworm
ENV NODE_ENV=production

RUN apt-get update \
  && DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends \
    curl file git nano supervisor chromium \
    ca-certificates \
  && apt-get clean \
  && rm -rf /var/lib/apt/lists/*

RUN corepack enable && corepack prepare pnpm@latest --activate

# Copy built openclaw
COPY --from=openclaw-build /openclaw /openclaw
RUN chown -R node:node /openclaw

# Provide an openclaw executable
RUN printf '%s\n' '#!/usr/bin/env bash' 'exec node /openclaw/dist/index.js "$@"' > /usr/local/bin/openclaw \
  && chmod +x /usr/local/bin/openclaw

ENV PNPM_HOME="/opt/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN mkdir -p "$PNPM_HOME" && chown -R node:node /home/node

# setting node path
USER node
RUN mkdir -p /home/node/.npm-global && npm config set prefix /home/node/.npm-global
ENV PATH=~/.npm-global/bin:$PATH

# Install Homebrew
# RUN HOMEBREW_PREFIX=/home/node/.linuxbrew NONINTERACTIVE=1 /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
RUN mkdir -p /home/node/.linuxbrew && \
    curl -fsSL https://github.com/Homebrew/brew/tarball/master | tar xz --strip-components 1 -C /home/node/.linuxbrew
USER root
RUN echo 'eval "$(/home/node/.linuxbrew/bin/brew shellenv)"' >> /home/node/.bashrc && \
    chown node:node /home/node/.bashrc

# ================================
# Clawport
# ================================
# NOTICE: we change to user 'node' to avoid permission issues
USER node
ARG CLAWPORT_UPSTREAM_VERSION
RUN npm install -g clawport-ui@${CLAWPORT_UPSTREAM_VERSION}
RUN printf '%s\n' \
      'WORKSPACE_PATH=/home/node/.openclaw/workspace' \
      'OPENCLAW_BIN=/usr/local/bin/openclaw' \
      'OPENCLAW_GATEWAY_TOKEN=${OPENCLAW_GATEWAY_TOKEN}' \
      > /home/node/.npm-global/lib/node_modules/clawport-ui/.env.production

# ================================
# WebSocket server (/app/websocket)
# ================================
# NOTICE: we change to user 'node' to avoid permission issues
USER node
WORKDIR /app/websocket
COPY package.json ./
RUN pnpm install --prod
USER root
COPY src ./src

ENV PORT=3001

# ================================
# Supervisor + entrypoint
# ================================
RUN mkdir -p /etc/supervisord
COPY supervisord.conf /etc/supervisord/supervisord.conf
COPY entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

# Allow supervisord to run websocket and openclaw as user 'node'
RUN chown -R node:node /app

EXPOSE 3001 8080

HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
  CMD curl -f http://localhost:18789/health || exit 1

ENTRYPOINT ["/entrypoint.sh"]
