$ErrorActionPreference = "Stop"

Set-Location "$PSScriptRoot\mobile-expo"

Write-Host "=== BUILD FILE ANDROID (.APK) - DON CA KCN BAC DONG PHU ===" -ForegroundColor Cyan
Write-Host "Backend dich: https://donca-kcn-bacdongphu.onrender.com" -ForegroundColor Green
Write-Host ""

Write-Host "[1/2] Kiem tra dang nhap tai khoan Expo (mien phi tai https://expo.dev)..." -ForegroundColor Yellow
$ErrorActionPreference = "Continue"
$who = npx --yes eas-cli whoami 2>&1
$loggedIn = ($LASTEXITCODE -eq 0)
$ErrorActionPreference = "Stop"

if (-not $loggedIn) {
    Write-Host "Ban chua dang nhap Expo. Hay dang nhap tai khoan expo.dev cua ban:" -ForegroundColor Yellow
    npx --yes eas-cli login
} else {
    Write-Host "Da dang nhap Expo voi tai khoan: $who" -ForegroundColor Green
}

Write-Host ""
Write-Host "[2/2] Bat dau dong goi file .APK tren Expo Cloud (mien phi, mat ~8-12 phut)..." -ForegroundColor Cyan
Write-Host "Luu y: Neu duoc hoi 'Generate a new Android Keystore?', hay bam Enter (Yes)." -ForegroundColor Yellow
npx --yes eas-cli build -p android --profile preview
