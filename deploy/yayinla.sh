#!/bin/bash
# Ön yüzü derler, .NET uygulamasının wwwroot'una koyar ve Windows/IIS (32 bit uygulama havuzu) için yayın paketi üretir.
# Çıktı: deploy/publish/  → sunucudaki site köküne yüklenir (web.config sunucuda kalır, üzerine yazılmaz).
set -euo pipefail
cd "$(dirname "$0")/.."
(cd frontend && npm ci && npm run build:server)
dotnet publish backend/src/KtlLojistik.Api -c Release -r win-x86 --self-contained false -o deploy/publish
rm -f deploy/publish/appsettings.Development.json deploy/publish/web.config
echo "Hazır: deploy/publish (web.config'i sunucudaki gerçek değerlerle koruyun)"
