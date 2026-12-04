# iniciar-frontend.ps1
# Sobe o painel Next.js nessa janela. Chamado automaticamente pelo
# iniciar-dev.ps1.

$frontendPath = Join-Path $PSScriptRoot "frontend"
$nodeModulesPath = Join-Path $frontendPath "node_modules"

if (-not (Test-Path $nodeModulesPath)) {
    Write-Host "Primeira vez rodando o painel, instalando dependencias..." -ForegroundColor Yellow
    Push-Location $frontendPath
    npm install
    Pop-Location
}

Write-Host "Subindo o painel Next.js..." -ForegroundColor Cyan
Set-Location $frontendPath
npm run dev
