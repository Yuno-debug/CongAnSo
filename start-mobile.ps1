$ErrorActionPreference = "Stop"

Write-Host "Dang khoi dong Ung dung React Native Expo (Android APK + iPhone Safari Web PWA)..." -ForegroundColor Cyan
Write-Host "- Bam 'w' de mo ban Web PWA tren trinh duyet" -ForegroundColor Green
Write-Host "- Hoac quet ma QR bang app Expo Go tren dien thoai" -ForegroundColor Green

Set-Location "$PSScriptRoot\mobile-expo"
npx expo start
