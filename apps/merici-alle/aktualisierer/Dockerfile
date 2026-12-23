# Merici-Aktualisierer (aktualisierer.sh): Docker-CLI mit Compose, Zeitzonen und dem Skript.
# Gebaut von .github/workflows/image.yml als ghcr.io/<owner>/merici-aktualisierer. Build-Kontext ist dieser Ordner.
FROM docker:29-cli
LABEL org.opencontainers.image.source="https://github.com/Loewe1000/merici" \
      org.opencontainers.image.title="Merici-Aktualisierer" \
      org.opencontainers.image.description="Holt neue Merici-Versionen zur eingestellten Zeit, mit Sicherung und Rücksprung" \
      org.opencontainers.image.licenses="PolyForm-Noncommercial-1.0.0"
RUN apk add --no-cache tzdata
# docker:cli zeigt sonst auf tcp://docker:2375 (Docker-in-Docker); hier spricht der Aktualisierer mit dem Docker des Servers
ENV DOCKER_HOST=unix:///var/run/docker.sock \
    TZ=Europe/Berlin
COPY aktualisierer.sh /usr/local/bin/aktualisierer
RUN chmod 755 /usr/local/bin/aktualisierer
ENTRYPOINT ["aktualisierer"]
