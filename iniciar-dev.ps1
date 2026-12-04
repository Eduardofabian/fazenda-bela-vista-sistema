# iniciar-dev.ps1
# Abre 3 janelas separadas: Docker (backend+banco), painel Next.js, e o
# app do peao no emulador Android. Roda a partir da raiz do projeto:
# .\iniciar-dev.ps1

$raiz = $PSScriptRoot

Write-Host "Abrindo janela do Docker (backend + banco)..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-ExecutionPolicy", "Bypass", "-File", (Join-Path $raiz "iniciar-docker.ps1")

Write-Host "Abrindo janela do painel (Next.js)..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-ExecutionPolicy", "Bypass", "-File", (Join-Path $raiz "iniciar-frontend.ps1")

$emuladorExe = Join-Path $env:LOCALAPPDATA "Android\Sdk\emulator\emulator.exe"
$appPeaoPath = Join-Path $raiz "app_peao"

if ((Test-Path $emuladorExe) -and (Test-Path $appPeaoPath)) {
    Write-Host "Abrindo janela do app do peao (emulador + flutter)..." -ForegroundColor Cyan
    Start-Process powershell -ArgumentList "-NoExit", "-ExecutionPolicy", "Bypass", "-File", (Join-Path $raiz "iniciar-app-peao.ps1")
} else {
    Write-Host "Emulador ou pasta app_peao nao encontrados - pulei essa parte." -ForegroundColor Yellow
    Write-Host "  Esperado em: $emuladorExe"
    Write-Host "  e em:        $appPeaoPath"
}

Write-Host ""
Write-Host "Abri 3 janelas: Docker, Painel e App do peao. Acompanha cada uma." -ForegroundColor Green
Write-Host "  Painel:        http://localhost:3000/"
Write-Host "  Admin Django:  http://localhost:8000/admin/"
Write-Host ""
