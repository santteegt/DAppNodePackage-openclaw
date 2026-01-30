FROM node:22-bookworm

WORKDIR /app

RUN corepack enable && corepack prepare pnpm@latest --activate
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"

COPY package.json ./
RUN pnpm install --prod

COPY src ./src

EXPOSE 3001

ENV PORT=3001
CMD ["pnpm", "start"]
