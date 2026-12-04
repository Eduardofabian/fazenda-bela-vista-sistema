# comandos.ps1
# Comandos personalizados pro dev do projeto. Pra ficarem disponiveis em
# qualquer terminal (sem precisar rodar esse arquivo toda vez), adicione
# UMA vez ao seu perfil do PowerShell:
#
#   notepad $PROFILE
#
# e cole essa linha no final (criando o arquivo se ele nao existir):
#
#   . "C:\Users\Fabian\Desktop\PROJETOS\projeto libero\fazenda-bela-vista-sistema\comandos.ps1"
#
# Depois disso, basta abrir qualquer terminal novo e digitar "iniciar".

function iniciar {
    $raiz = "C:\Users\Fabian\Desktop\PROJETOS\projeto libero\fazenda-bela-vista-sistema"
    if (-not (Test-Path $raiz)) {
        Write-Host "Nao achei o projeto em $raiz" -ForegroundColor Red
        return
    }

    $specs = @(
        @{ Nome = "docker";   Cor = "Cyan";   Script = "iniciar-docker.ps1" }
        @{ Nome = "painel";   Cor = "Yellow"; Script = "iniciar-frontend.ps1" }
        @{ Nome = "app_peao"; Cor = "Green";  Script = "iniciar-app-peao.ps1" }
    )

    $jobs = foreach ($s in $specs) {
        $caminho = Join-Path $raiz $s.Script
        if (Test-Path $caminho) {
            [PSCustomObject]@{
                Nome = $s.Nome
                Cor  = $s.Cor
                Job  = Start-Job -Name $s.Nome -ScriptBlock { & $using:caminho }
            }
        }
    }

    Write-Host ""
    Write-Host "Rodando docker + painel + app do peao em segundo plano." -ForegroundColor Magenta
    Write-Host "Ctrl+C sai do acompanhamento do log (eles continuam rodando)." -ForegroundColor Magenta
    Write-Host "Digita 'pararfp' pra derrubar tudo." -ForegroundColor Magenta
    Write-Host ""

    $global:__fp_jobs = $jobs
    try {
        while ($true) {
            foreach ($j in $jobs) {
                Receive-Job -Job $j.Job | ForEach-Object { Write-Host "[$($j.Nome)] $_" -ForegroundColor $j.Cor }
            }
            Start-Sleep -Milliseconds 400
        }
    } finally {
        Write-Host ""
        Write-Host "Saiu do log (os processos continuam rodando). Digita 'pararfp' quando quiser derrubar tudo." -ForegroundColor Magenta
    }
}

function pararfp {
    if ($global:__fp_jobs) {
        $global:__fp_jobs | ForEach-Object {
            Stop-Job -Job $_.Job -ErrorAction SilentlyContinue
            Remove-Job -Job $_.Job -Force -ErrorAction SilentlyContinue
        }
        $global:__fp_jobs = $null
        Write-Host "Processos em segundo plano derrubados." -ForegroundColor Magenta
    } else {
        Write-Host "Nada rodando (ou esse e' um terminal novo, sem os jobs)." -ForegroundColor Yellow
    }
}
