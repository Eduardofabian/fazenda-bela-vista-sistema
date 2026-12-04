# iniciar-app-peao.ps1
# Sobe o emulador Android e, assim que ele terminar de carregar, roda o app
# do peão (Flutter). Chamado automaticamente pelo iniciar-dev.ps1 numa
# janela separada — não precisa rodar este arquivo na mão.

$appPeaoPath = Join-Path $PSScriptRoot "app_peao"
$emuladorExe = Join-Path $env:LOCALAPPDATA "Android\Sdk\emulator\emulator.exe"
$adbExe = Join-Path $env:LOCALAPPDATA "Android\Sdk\platform-tools\adb.exe"
$avdNome = "Medium_Phone_API_37.0"

Write-Host "Subindo o emulador ($avdNome)..." -ForegroundColor Cyan
Start-Process $emuladorExe -ArgumentList "-avd", $avdNome

Write-Host "Esperando o Android terminar de carregar (pode levar um tempinho na primeira vez)..." -ForegroundColor Yellow
& $adbExe wait-for-device | Out-Null

$pronto = ""
do {
    Start-Sleep -Seconds 2
    $pronto = (& $adbExe shell getprop sys.boot_completed 2>$null | Out-String).Trim()
} while ($pronto -ne "1")

Write-Host "Emulador pronto. Rodando o app..." -ForegroundColor Green
Set-Location $appPeaoPath
flutter run -d emulator-5554
