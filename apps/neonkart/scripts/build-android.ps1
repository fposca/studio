param([switch]$SkipWeb)
$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path $PSScriptRoot -Parent
$workspaceRoot = (Resolve-Path (Join-Path $projectRoot '../..')).Path
if (-not $env:JAVA_HOME) { $env:JAVA_HOME = 'C:\Program Files\Android\Android Studio\jbr' }
if (-not $env:ANDROID_HOME) { $env:ANDROID_HOME = Join-Path $env:LOCALAPPDATA 'Android\Sdk' }
if (-not (Test-Path (Join-Path $env:JAVA_HOME 'bin/java.exe'))) { throw 'No se encontro Java 21. Configura JAVA_HOME.' }
if (-not (Test-Path $env:ANDROID_HOME)) { throw 'Configura ANDROID_HOME con la carpeta del SDK.' }
Push-Location $projectRoot
try {
    if (-not $SkipWeb) {
        & node (Join-Path $workspaceRoot 'node_modules/vite/bin/vite.js') build --config vite.android.config.js --configLoader runner
        if ($LASTEXITCODE -ne 0) { throw 'Fallo el build web de NeonKart.' }
    }
    & node 'scripts/make-android-icons.mjs'
    if ($LASTEXITCODE -ne 0) { throw 'Fallo la generacion de iconos Android de NeonKart.' }
    & node 'node_modules/@capacitor/cli/bin/capacitor' sync android
    if ($LASTEXITCODE -ne 0) { throw 'Fallo Capacitor sync.' }
    Push-Location 'android'
    try {
        & .\gradlew.bat assembleDebug --console=plain
        if ($LASTEXITCODE -ne 0) { throw 'Fallo la compilacion Android.' }
    } finally { Pop-Location }
    $destination = Join-Path $workspaceRoot 'release-assets'
    New-Item -ItemType Directory -Path $destination -Force | Out-Null
    $version = (Get-Content (Join-Path $projectRoot 'package.json') -Raw | ConvertFrom-Json).version
    $apk = Join-Path $destination "neonkart-v$version-android-test.apk"
    Copy-Item -LiteralPath 'android/app/build/outputs/apk/debug/app-debug.apk' -Destination $apk -Force
    $buildTools = Get-ChildItem (Join-Path $env:ANDROID_HOME 'build-tools') -Directory | Sort-Object Name -Descending | Where-Object { Test-Path (Join-Path $_.FullName 'apksigner.bat') } | Select-Object -First 1
    if (-not $buildTools) { throw 'No se encontro apksigner en Android SDK build-tools.' }
    & (Join-Path $buildTools.FullName 'apksigner.bat') verify --verbose --print-certs $apk
    if ($LASTEXITCODE -ne 0) { throw 'La firma del APK no paso la verificacion.' }
    Get-FileHash -LiteralPath $apk -Algorithm SHA256 | Format-List
    Write-Host "APK de prueba: $apk"
} finally { Pop-Location }
