param([switch]$SkipWeb, [switch]$LocalTest)
$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path $PSScriptRoot -Parent
$workspaceRoot = (Resolve-Path (Join-Path $projectRoot '../..')).Path
if (-not $env:JAVA_HOME) { $env:JAVA_HOME = 'C:\Program Files\Android\Android Studio\jbr' }
if (-not $env:ANDROID_HOME) { $env:ANDROID_HOME = Join-Path $env:LOCALAPPDATA 'Android\Sdk' }
$keytool = Join-Path $env:JAVA_HOME 'bin/keytool.exe'
if (-not (Test-Path -LiteralPath $keytool)) { throw 'No se encontro Java con keytool.' }
if (-not (Test-Path -LiteralPath $env:ANDROID_HOME)) { throw 'No se encontro Android SDK.' }

$version = (Get-Content (Join-Path $projectRoot 'package.json') -Raw | ConvertFrom-Json).version
$artifactKind = if ($LocalTest) { "local-test" } else { "release" }
$destination = Join-Path $workspaceRoot "release-assets/neonkart-v$version-android-$artifactKind.apk"
if (Test-Path -LiteralPath $destination) { throw "El APK ya existe y no se sobrescribira: $destination" }

Push-Location $projectRoot
try {
    if (-not $SkipWeb) {
        & node (Join-Path $workspaceRoot 'node_modules/vite/bin/vite.js') build --config vite.android.config.js --configLoader runner
        if ($LASTEXITCODE -ne 0) { throw 'Fallo el build web Android.' }
    }
    & node 'scripts/make-android-icons.mjs'
    if ($LASTEXITCODE -ne 0) { throw 'Fallo la generacion de iconos Android.' }
    & node 'node_modules/@capacitor/cli/bin/capacitor' sync android
    if ($LASTEXITCODE -ne 0) { throw 'Fallo Capacitor sync.' }
    Push-Location 'android'
    try {
        & .\gradlew.bat assembleRelease --console=plain
        if ($LASTEXITCODE -ne 0) { throw 'Fallo la compilacion Android release.' }
    } finally { Pop-Location }

    $unsigned = Join-Path $projectRoot 'android/app/build/outputs/apk/release/app-release-unsigned.apk'
    if (-not (Test-Path -LiteralPath $unsigned)) { throw 'Gradle no genero el APK release sin firmar.' }
    $buildTools = Get-ChildItem (Join-Path $env:ANDROID_HOME 'build-tools') -Directory |
      Sort-Object Name -Descending | Where-Object { Test-Path (Join-Path $_.FullName 'apksigner.bat') } | Select-Object -First 1
    if (-not $buildTools) { throw 'No se encontro apksigner en Android SDK.' }
    $apksigner = Join-Path $buildTools.FullName 'apksigner.bat'

    $keyDirectory = Join-Path $env:USERPROFILE '.android'
    $keystore = Join-Path $keyDirectory 'neonkart-release.jks'
    $protectedPassword = Join-Path $keyDirectory 'neonkart-release-password.dpapi'
    $alias = 'neonkart-release'
    $hadPassword = [bool]$env:NEONKART_RELEASE_PASSWORD
    try {
        if (-not (Test-Path -LiteralPath $keystore)) {
            if (Test-Path -LiteralPath $protectedPassword) { throw 'Hay una contrasena protegida sin su clave de firma NeonKart.' }
            New-Item -ItemType Directory -Path $keyDirectory -Force | Out-Null
            $randomBytes = New-Object byte[] 32
            $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
            try { $rng.GetBytes($randomBytes) } finally { $rng.Dispose() }
            $env:NEONKART_RELEASE_PASSWORD = [Convert]::ToBase64String($randomBytes)
            & $keytool -genkeypair -keystore $keystore -alias $alias -keyalg RSA -keysize 3072 -validity 10000 `
              -dname 'CN=NeonKart, O=NeonBoy, C=AR' -storetype PKCS12 `
              -storepass:env NEONKART_RELEASE_PASSWORD -keypass:env NEONKART_RELEASE_PASSWORD -noprompt
            if ($LASTEXITCODE -ne 0) { throw 'No se pudo crear la clave de release NeonKart.' }
            ConvertTo-SecureString $env:NEONKART_RELEASE_PASSWORD -AsPlainText -Force |
              ConvertFrom-SecureString | Set-Content -LiteralPath $protectedPassword -Encoding UTF8
        } elseif (-not $env:NEONKART_RELEASE_PASSWORD) {
            if (-not (Test-Path -LiteralPath $protectedPassword)) { throw 'Falta la contrasena protegida de la clave NeonKart.' }
            $secure = ConvertTo-SecureString (Get-Content -LiteralPath $protectedPassword -Raw).Trim()
            $env:NEONKART_RELEASE_PASSWORD = [System.Net.NetworkCredential]::new('', $secure).Password
        }

        New-Item -ItemType Directory -Path (Split-Path $destination -Parent) -Force | Out-Null
        & $apksigner sign --ks $keystore --ks-key-alias $alias `
          --ks-pass env:NEONKART_RELEASE_PASSWORD --key-pass env:NEONKART_RELEASE_PASSWORD `
          --out $destination $unsigned
        if ($LASTEXITCODE -ne 0) { throw 'Fallo la firma del APK release.' }
        & $apksigner verify --verbose --print-certs $destination
        if ($LASTEXITCODE -ne 0) { throw 'La firma del APK release no paso la verificacion.' }
        Get-FileHash -LiteralPath $destination -Algorithm SHA256 | Format-List
        Write-Host "APK release: $destination"
    } finally {
        if (-not $hadPassword) { Remove-Item Env:\NEONKART_RELEASE_PASSWORD -ErrorAction SilentlyContinue }
    }
} finally { Pop-Location }
