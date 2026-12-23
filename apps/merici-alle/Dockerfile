# Merici in einem Container: Mathe, Physik und Informatik hinter einem Verteiler (verteiler.mjs), eine Adresse für alle Fächer
# (https://merici.schule.example/mathe/, /physik/, /informatik/, auf / die Fach-Auswahl). Anleitung: apps/merici-alle/README.md
# Build-Kontext ist das Monorepo-Wurzelverzeichnis: docker build -f apps/merici-alle/Dockerfile .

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
# Manifeste zuerst: npm ci läuft so nur neu, wenn sich Abhängigkeiten ändern
COPY package.json package-lock.json ./
COPY packages/kern/package.json ./packages/kern/
COPY packages/kurse/package.json ./packages/kurse/
COPY packages/luecken/package.json ./packages/luecken/
COPY packages/noten/package.json ./packages/noten/
COPY packages/sprachen/package.json ./packages/sprachen/
COPY apps/merici-mathe/package.json ./apps/merici-mathe/
COPY apps/merici-physik/package.json ./apps/merici-physik/
COPY apps/merici-informatik/package.json ./apps/merici-informatik/
COPY apps/merici-musik/package.json ./apps/merici-musik/
COPY apps/merici-deutsch/package.json ./apps/merici-deutsch/
COPY apps/merici-englisch/package.json ./apps/merici-englisch/
COPY apps/merici-franzoesisch/package.json ./apps/merici-franzoesisch/
COPY apps/merici-spanisch/package.json ./apps/merici-spanisch/
COPY apps/merici-latein/package.json ./apps/merici-latein/
RUN npm ci --workspace apps/merici-mathe --workspace apps/merici-physik --workspace apps/merici-informatik --workspace apps/merici-musik --workspace apps/merici-deutsch --workspace apps/merici-englisch --workspace apps/merici-franzoesisch --workspace apps/merici-spanisch --workspace apps/merici-latein --include-workspace-root
COPY packages ./packages
# Platzhalter, falls keine abweichenden App-eigenen Versionen installiert wurden (werden ins Laufzeit-Image kopiert)
RUN mkdir -p apps/merici-mathe/node_modules apps/merici-physik/node_modules apps/merici-informatik/node_modules apps/merici-musik/node_modules apps/merici-deutsch/node_modules apps/merici-englisch/node_modules apps/merici-franzoesisch/node_modules apps/merici-spanisch/node_modules apps/merici-latein/node_modules
COPY apps/merici-mathe ./apps/merici-mathe
COPY apps/merici-physik ./apps/merici-physik
COPY apps/merici-informatik ./apps/merici-informatik
COPY apps/merici-musik ./apps/merici-musik
COPY apps/merici-deutsch ./apps/merici-deutsch
COPY apps/merici-englisch ./apps/merici-englisch
COPY apps/merici-franzoesisch ./apps/merici-franzoesisch
COPY apps/merici-spanisch ./apps/merici-spanisch
COPY apps/merici-latein ./apps/merici-latein
# „Fach wechseln“ führt zur Startseite des Verteilers (eine Ebene über dem Fach)
ENV VITE_START_URL=../
# Versionsvermerk (packages/kern/build-info.ts): Das fertige Image aus GitHub (.github/workflows/image.yml) bekommt Commit und
# Zeiten als Build-Argumente. Ohne sie bleibt die build-info.json, die das Deploy-Skript mitschickt (oder „unbekannt“).
ARG BUILD_REV=""
ARG BUILD_COMMIT_AT=""
ARG BUILD_AT=""
RUN set -eu; for app in merici-mathe merici-physik merici-informatik merici-musik merici-deutsch merici-englisch merici-franzoesisch merici-spanisch merici-latein; do \
      f="apps/$app/build-info.json"; \
      if [ -n "$BUILD_REV" ]; then printf '{"rev":"%s","commitAt":"%s","deployedAt":"%s","quelle":"image"}\n' "$BUILD_REV" "$BUILD_COMMIT_AT" "$BUILD_AT" > "$f"; \
      elif [ ! -f "$f" ]; then echo '{"rev":"unbekannt"}' > "$f"; fi; \
    done
RUN npm run build:docker --workspace apps/merici-mathe \
 && npm run build:docker --workspace apps/merici-physik \
 && npm run build:docker --workspace apps/merici-informatik \
 && npm run build:docker --workspace apps/merici-musik \
 && npm run build:docker --workspace apps/merici-deutsch \
 && npm run build:docker --workspace apps/merici-englisch \
 && npm run build:docker --workspace apps/merici-franzoesisch \
 && npm run build:docker --workspace apps/merici-spanisch \
 && npm run build:docker --workspace apps/merici-latein

FROM node:22-bookworm-slim
WORKDIR /repo/apps/merici-alle
# Herkunft des Images (verknüpft das Paket auf ghcr.io mit dem Repository)
LABEL org.opencontainers.image.source="https://github.com/Loewe1000/merici" \
      org.opencontainers.image.title="Merici" \
      org.opencontainers.image.description="Merici: Mathe, Physik, Informatik und Musik in einem Container" \
      org.opencontainers.image.licenses="PolyForm-Noncommercial-1.0.0 AND CC-BY-NC-SA-4.0"
# NODE_OPTIONS: Heap je Fach-Thread höchstens 1 GB (gilt für jeden Thread einzeln, wie früher je Container). TZ: Tagesgrenzen nach deutscher Zeit.
ENV NODE_ENV=production \
    PORT=8787 \
    DATA_DIR=/data \
    NODE_NO_WARNINGS=1 \
    NODE_OPTIONS=--max-old-space-size=1024 \
    HOME=/tmp \
    TZ=Europe/Berlin
COPY --from=typst /usr/local/bin/typst /usr/local/bin/typst
COPY --from=build /repo/node_modules /repo/node_modules
COPY --from=build /repo/packages /repo/packages
COPY --from=build /repo/package.json /repo/package.json
COPY --from=build /repo/apps/merici-mathe/node_modules /repo/apps/merici-mathe/node_modules
COPY --from=build /repo/apps/merici-mathe/dist /repo/apps/merici-mathe/dist
COPY apps/merici-mathe/package.json apps/merici-mathe/tsconfig.json /repo/apps/merici-mathe/
COPY --from=build /repo/apps/merici-mathe/build-info.json /repo/apps/merici-mathe/build-info.json
COPY apps/merici-mathe/server /repo/apps/merici-mathe/server
COPY apps/merici-mathe/src /repo/apps/merici-mathe/src
COPY --from=build /repo/apps/merici-physik/node_modules /repo/apps/merici-physik/node_modules
COPY --from=build /repo/apps/merici-physik/dist /repo/apps/merici-physik/dist
COPY apps/merici-physik/package.json apps/merici-physik/tsconfig.json /repo/apps/merici-physik/
COPY --from=build /repo/apps/merici-physik/build-info.json /repo/apps/merici-physik/build-info.json
COPY apps/merici-physik/server /repo/apps/merici-physik/server
COPY apps/merici-physik/src /repo/apps/merici-physik/src
COPY --from=build /repo/apps/merici-informatik/node_modules /repo/apps/merici-informatik/node_modules
COPY --from=build /repo/apps/merici-informatik/dist /repo/apps/merici-informatik/dist
COPY apps/merici-informatik/package.json apps/merici-informatik/tsconfig.json /repo/apps/merici-informatik/
COPY --from=build /repo/apps/merici-informatik/build-info.json /repo/apps/merici-informatik/build-info.json
COPY apps/merici-informatik/server /repo/apps/merici-informatik/server
COPY apps/merici-informatik/src /repo/apps/merici-informatik/src
COPY --from=build /repo/apps/merici-musik/node_modules /repo/apps/merici-musik/node_modules
COPY --from=build /repo/apps/merici-musik/dist /repo/apps/merici-musik/dist
COPY apps/merici-musik/package.json apps/merici-musik/tsconfig.json /repo/apps/merici-musik/
COPY --from=build /repo/apps/merici-musik/build-info.json /repo/apps/merici-musik/build-info.json
COPY apps/merici-musik/server /repo/apps/merici-musik/server
COPY apps/merici-musik/src /repo/apps/merici-musik/src
# Sprachfächer: gemeinsamer Code in packages/sprachen, dazu je App public (Rückfall für das Logo auf den Code-Karten)
COPY --from=build /repo/apps/merici-deutsch/node_modules /repo/apps/merici-deutsch/node_modules
COPY --from=build /repo/apps/merici-deutsch/dist /repo/apps/merici-deutsch/dist
COPY apps/merici-deutsch/package.json apps/merici-deutsch/tsconfig.json /repo/apps/merici-deutsch/
COPY --from=build /repo/apps/merici-deutsch/build-info.json /repo/apps/merici-deutsch/build-info.json
COPY apps/merici-deutsch/server /repo/apps/merici-deutsch/server
COPY apps/merici-deutsch/src /repo/apps/merici-deutsch/src
COPY apps/merici-deutsch/public /repo/apps/merici-deutsch/public
COPY --from=build /repo/apps/merici-englisch/node_modules /repo/apps/merici-englisch/node_modules
COPY --from=build /repo/apps/merici-englisch/dist /repo/apps/merici-englisch/dist
COPY apps/merici-englisch/package.json apps/merici-englisch/tsconfig.json /repo/apps/merici-englisch/
COPY --from=build /repo/apps/merici-englisch/build-info.json /repo/apps/merici-englisch/build-info.json
COPY apps/merici-englisch/server /repo/apps/merici-englisch/server
COPY apps/merici-englisch/src /repo/apps/merici-englisch/src
COPY apps/merici-englisch/public /repo/apps/merici-englisch/public
COPY --from=build /repo/apps/merici-franzoesisch/node_modules /repo/apps/merici-franzoesisch/node_modules
COPY --from=build /repo/apps/merici-franzoesisch/dist /repo/apps/merici-franzoesisch/dist
COPY apps/merici-franzoesisch/package.json apps/merici-franzoesisch/tsconfig.json /repo/apps/merici-franzoesisch/
COPY --from=build /repo/apps/merici-franzoesisch/build-info.json /repo/apps/merici-franzoesisch/build-info.json
COPY apps/merici-franzoesisch/server /repo/apps/merici-franzoesisch/server
COPY apps/merici-franzoesisch/src /repo/apps/merici-franzoesisch/src
COPY apps/merici-franzoesisch/public /repo/apps/merici-franzoesisch/public
COPY --from=build /repo/apps/merici-spanisch/node_modules /repo/apps/merici-spanisch/node_modules
COPY --from=build /repo/apps/merici-spanisch/dist /repo/apps/merici-spanisch/dist
COPY apps/merici-spanisch/package.json apps/merici-spanisch/tsconfig.json /repo/apps/merici-spanisch/
COPY --from=build /repo/apps/merici-spanisch/build-info.json /repo/apps/merici-spanisch/build-info.json
COPY apps/merici-spanisch/server /repo/apps/merici-spanisch/server
COPY apps/merici-spanisch/src /repo/apps/merici-spanisch/src
COPY apps/merici-spanisch/public /repo/apps/merici-spanisch/public
COPY --from=build /repo/apps/merici-latein/node_modules /repo/apps/merici-latein/node_modules
COPY --from=build /repo/apps/merici-latein/dist /repo/apps/merici-latein/dist
COPY apps/merici-latein/package.json apps/merici-latein/tsconfig.json /repo/apps/merici-latein/
COPY --from=build /repo/apps/merici-latein/build-info.json /repo/apps/merici-latein/build-info.json
COPY apps/merici-latein/server /repo/apps/merici-latein/server
COPY apps/merici-latein/src /repo/apps/merici-latein/src
COPY apps/merici-latein/public /repo/apps/merici-latein/public
COPY apps/merici-alle/verteiler.mjs apps/merici-alle/faecher.mjs apps/merici-alle/fach.mjs apps/merici-alle/fach-worker.mjs apps/merici-alle/startentscheidung.mjs apps/merici-alle/env-zusammenfuehren.mjs apps/merici-alle/spike-0b.mjs apps/merici-alle/wurzel-app.mjs apps/merici-alle/nur-admin.mjs ./
COPY apps/merici-alle/start ./start
RUN mkdir -p /data && chown node:node /data
# Testsystem: Die Löschfrist data/.testkopie-ablauf schreibt nur der Host (Eigner root, Modus 0444, scripts/testkopie-holen.sh). Der Nutzer
# node ist nie ihr Eigner; verteiler.mjs und fach.mjs behandeln eine Datei des Containernutzers als manipulierbar (kein Start).
USER node
EXPOSE 8787
VOLUME ["/data"]
# /healthz meldet die Phase (pruefen, schema, laeuft) und fragt alle laufenden Fächer ab. Startphase 600 s: die einmalige Übernahme
# alter Einzeldateien und die Schema-Phase nach einem Update dürfen dauern (gesund wird der Container trotzdem sofort, wenn er antwortet)
HEALTHCHECK --interval=30s --timeout=8s --start-period=600s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||8787)+'/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "verteiler.mjs"]
