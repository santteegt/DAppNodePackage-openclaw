ARG COGNEE_UPSTREAM_VERSION             # e.g. v1.2.3
FROM cognee/cognee:${COGNEE_UPSTREAM_VERSION}

RUN apt-get update && apt-get install -y \
    git \
    curl \
    wget \
    libatomic1 \
    supervisor \
    && rm -rf /var/lib/apt/lists/*


# ================================
# Supervisor + entrypoint
# ================================
RUN mkdir -p /etc/supervisord /var/log/supervisor
COPY supervisord.conf /etc/supervisord/supervisord.conf
COPY cognee-ui-server.py /app/cognee-ui-server.py

ENTRYPOINT ["supervisord", "-c", "/etc/supervisord/supervisord.conf"]