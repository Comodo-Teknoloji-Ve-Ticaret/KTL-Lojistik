#!/bin/bash
# AYRIK KURULUM: ön yüz sitenin köküne (statik), backend /api klasörüne.
# Çıktı: deploy/publish/client → site kökü,  deploy/publish/api → /api klasörü.
# web.config: kök için deploy/kok.web.config; /api için api.web.config.ornek'teki gerçek değerlerle sunucuda tutulan dosya.
set -euo pipefail
cd "$(dirname "$0")/.."
rm -rf deploy/publish/client deploy/publish/api
mkdir -p deploy/publish
(cd frontend && npm ci && npm run build:static)
cp -R frontend/dist deploy/publish/client
cp deploy/kok.web.config deploy/publish/client/web.config
# Kendi içinde .NET çalışma ortamıyla (sunucuda .NET 10 kurulu olmasa da çalışır); 32 bit uygulama havuzu.
dotnet publish backend/src/KtlLojistik.Api -c Release -r win-x86 --self-contained true -o deploy/publish/api
rm -rf deploy/publish/api/wwwroot deploy/publish/api/appsettings.Development.json deploy/publish/api/appsettings.Production.json deploy/publish/api/web.config
echo "Hazır: deploy/publish/client (kök) ve deploy/publish/api (/api). /api'deki web.config sunucuda korunur."
