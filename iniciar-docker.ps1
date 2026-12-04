# iniciar-docker.ps1
# Abre o Docker Desktop se precisar, sobe backend+banco, e fica mostrando
# os logs nessa janela. Chamado automaticamente pelo iniciar-dev.ps1.

docker info > $null 2>&1
if ($LASTEXITCODE -ne 0) {
    $dockerDesktopExe = Join-Path $env:ProgramFiles "Docker\Docker\Docker Desktop.exe"
    if (Test-Path $dockerDesktopExe) {
        Write-Host "Docker Desktop nao esta aberto. Abrindo..." -ForegroundColor Yellow
        Start-Process $dockerDesktopExe

        Write-Host "Esperando o Docker ficar pronto (pode levar um tempinho)..." -ForegroundColor Yellow
        $tentativas = 0
        do {
            Start-Sleep -Seconds 3
            docker info > $null 2>&1
            $tentativas++
        } while (($LASTEXITCODE -ne 0) -and ($tentativas -lt 40))

        if ($LASTEXITCODE -ne 0) {
            Write-Host "Docker nao ficou pronto a tempo. Espera ele terminar de abrir e roda o script de novo." -ForegroundColor Red
            return
        }
        Write-Host "Docker pronto." -ForegroundColor Green
    } else {
        Write-Host "Docker Desktop nao esta aberto e nao encontrei ele em: $dockerDesktopExe" -ForegroundColor Red
        Write-Host "Abre o Docker Desktop na mao e roda o script de novo." -ForegroundColor Red
        return
    }
}

Set-Location $PSScriptRoot
Write-Host "Subindo backend (Django) + banco (Postgres)..." -ForegroundColor Cyan
docker compose up -d

if ($LASTEXITCODE -ne 0) {
    Write-Host "Docker compose falhou ao subir os containers." -ForegroundColor Red
    return
}

Write-Host ""
Write-Host "Containers no ar. Mostrando os logs (fechar essa janela nao para os containers):" -ForegroundColor Green
docker compose logs -f
