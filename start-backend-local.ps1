$ErrorActionPreference = "Stop"

# Tu dong nap bien moi truong tu file .env (neu co)
$envFile = Join-Path $PSScriptRoot ".env"
if (Test-Path $envFile) {
    Get-Content $envFile | ForEach-Object {
        $line = $_.Trim()
        if ($line -and -not $line.StartsWith("#") -and $line.Contains("=")) {
            $parts = $line.Split("=", 2)
            $key = $parts[0].Trim()
            $val = $parts[1].Trim()
            [Environment]::SetEnvironmentVariable($key, $val, "Process")
        }
    }
    Write-Host "Da nap cau hinh tu .env (AI Mode: $env:APP_AI_MODE, Model: $env:APP_AI_MODEL)" -ForegroundColor Yellow
}

# Su dung JDK 21 da cai san tren may (vi PATH mac dinh dang tro JDK 8)
$env:JAVA_HOME = "C:\Users\USER\.jdks\ms-21.0.13.0.2"
$env:PATH = "$env:JAVA_HOME\bin;$env:PATH"

$mvn = "C:\Program Files\JetBrains\IntelliJ IDEA 2026.1.2\plugins\maven-plugin\lib\maven3\bin\mvn.cmd"

Write-Host "Dang khoi dong Java Spring Boot Backend (che do local H2 - khong can Docker)..." -ForegroundColor Cyan
Write-Host "API se chay tai: http://localhost:8080" -ForegroundColor Green

Set-Location "$PSScriptRoot\backend-java"
& $mvn spring-boot:run "-Dspring-boot.run.profiles=local"
