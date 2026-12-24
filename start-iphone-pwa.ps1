$ErrorActionPreference = "Stop"

Set-Location "$PSScriptRoot\mobile-expo"
if (-not (Test-Path ".\dist\index.html")) {
    Write-Host "Dang dong goi ban Web PWA..." -ForegroundColor Yellow
    npm run build:web-pwa
}

node .\serve-pwa.mjs
