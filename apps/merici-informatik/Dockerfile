# Merici Informatik – ein Container: Node-Server (API, IServ-SSO, SQLite) liefert auch die gebaute Oberfläche aus.
# Gebaut wird auf dem Zielserver (passende CPU-Architektur), siehe scripts/deploy-schulserver.sh.
# Build-Kontext ist das Monorepo-Wurzelverzeichnis: docker build -f apps/merici-informatik/Dockerfile .

# Typst (Gesprächsbogen als PDF, server/export.ts): offizielles Release mit fester Version und geprüfter Prüfsumme.
# Statisch gelinkt (musl) – läuft ohne weitere Pakete im schlanken Laufzeit-Image. Schriften bringt server/typst/fonts mit.
FROM debian:bookworm-slim AS typst
# bleibt beim Aufräumen nach dem Deploy erhalten (scripts/deploy-app.sh), damit apt und der Download nicht jedes Mal laufen
LABEL schulplattform.keep=typst
ARG TYPST_VERSION=0.15.1
ARG TARGETARCH
RUN apt-get update \
 && apt-get install -y --no-install-recommends ca-certificates curl xz-utils \
 && rm -rf /var/lib/apt/lists/*
RUN set -eu; \
    arch="${TARGETARCH:-$(dpkg --print-architecture)}"; \
    case "$arch" in \
      amd64) triple=x86_64-unknown-linux-musl; sum=a6d077d0a95eed5a2eba715b2dae06be954f624ccbf85758a03f389ded33118c ;; \
      arm64) triple=aarch64-unknown-linux-musl; sum=5aa8d74a3d906e60ea12a66ac2f37f8eef1b14cbad7182a745e393a10c23dcee ;; \
      *) echo "Typst: Architektur $arch nicht vorgesehen" >&2; exit 1 ;; \
    esac; \
    curl -fsSL -o /tmp/typst.tar.xz "https://github.com/typst/typst/releases/download/v${TYPST_VERSION}/typst-${triple}.tar.xz"; \
    echo "${sum}  /tmp/typst.tar.xz" | sha256sum -c -; \
    tar -xJf /tmp/typst.tar.xz -C /tmp; \
    install -m 0755 "/tmp/typst-${triple}/typst" /usr/local/bin/typst; \
    /usr/local/bin/typst --version

FROM node:22-bookworm-slim AS build
WORKDIR /repo
# Nur die Abhängigkeiten dieser App (+ gemeinsame Pakete aus packages/) installieren – Manifeste zuerst, damit der Layer-Cache greift
# Nur die Manifeste: npm ci läuft so nur neu, wenn sich Abhängigkeiten ändern (nicht bei jeder Codeänderung in packages/)
COPY package.json package-lock.json ./
COPY packages/kern/package.json ./packages/kern/
COPY packages/kurse/package.json ./packages/kurse/
COPY packages/luecken/package.json ./packages/luecken/
COPY packages/noten/package.json ./packages/noten/
COPY packages/sprachen/package.json ./packages/sprachen/
COPY apps/merici-informatik/package.json ./apps/merici-informatik/
RUN npm ci --workspace apps/merici-informatik --include-workspace-root
COPY packages ./packages
# Platzhalter, falls keine abweichenden App-eigenen Versionen installiert wurden (wird ins Laufzeit-Image kopiert)
RUN mkdir -p apps/merici-informatik/node_modules
COPY apps/merici-informatik ./apps/merici-informatik
# Vite-Build nach apps/merici-informatik/dist/ (die Typprüfung läuft beim Deploy lokal, scripts/deploy-app.sh)
# Ziel von „Fach wechseln“ (Startseite der Fächer): wird in die Oberfläche eingebaut; Deploy-Skripte setzen START_URL
ARG VITE_START_URL=/
ENV VITE_START_URL=$VITE_START_URL
RUN npm run build:docker --workspace apps/merici-informatik

FROM node:22-bookworm-slim
WORKDIR /repo/apps/merici-informatik
# Datenbankdatei DATABASE_PATH: alter Name aus Kompatibilität
ENV NODE_ENV=production \
    PORT=8787 \
    DATABASE_PATH=/data/nutrotto.sqlite \
    NODE_NO_WARNINGS=1 \
    NODE_OPTIONS=--max-old-space-size=1024 \
    HOME=/tmp \
    TZ=Europe/Berlin
# NODE_OPTIONS: Heap des Haupt-Threads höchstens 1 GB (lebende Daten ca. 0,4 GB; ohne Grenze wuchs der Prozess durch noch nicht
# eingesammelten Müll auf über 1,5 GB). Der Worker für die Klassen-Auswertungen hat seine eigene Grenze (640 MB, class-compute.ts).
# TZ: Tagesgrenzen (Lernstand, Wochen, „diese Woche“) nach deutscher Zeit – Node bringt die Zeitzonen über ICU selbst mit
# tsx wird zur Laufzeit gebraucht (Server ist TypeScript) → node_modules komplett übernehmen (Wurzel-node_modules mit
# Workspace-Links nach packages/ und apps/merici-informatik/node_modules für abweichende Versionen); die Verzeichnisstruktur bleibt wie im Repo.
COPY --from=typst /usr/local/bin/typst /usr/local/bin/typst
COPY --from=build /repo/node_modules /repo/node_modules
COPY --from=build /repo/packages /repo/packages
COPY --from=build /repo/package.json /repo/package.json
COPY --from=build /repo/apps/merici-informatik/node_modules ./node_modules
COPY --from=build /repo/apps/merici-informatik/dist ./dist
# build-info.json (vom Deploy-Skript, falls vorhanden): Versionsvermerk für Verwaltung › Version
COPY apps/merici-informatik/package.json apps/merici-informatik/tsconfig.json apps/merici-informatik/build-info.jso[n] ./
COPY apps/merici-informatik/server ./server
COPY apps/merici-informatik/src ./src
RUN mkdir -p /data && chown node:node /data
USER node
EXPOSE 8787
VOLUME ["/data"]
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||8787)+'/api/config').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["../../node_modules/.bin/tsx", "server/index.ts"]
