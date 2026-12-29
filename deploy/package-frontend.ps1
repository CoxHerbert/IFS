[CmdletBinding()]
param(
    [ValidateSet('admin', 'portal', 'ledger', 'market', 'sky', 'all')]
    [string]$Target = 'all'
)

$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path -Parent $PSScriptRoot

function Build-Frontend([string]$Name) {
    $projectDir = Join-Path $repoRoot "ifs-$Name"
    Push-Location $projectDir
    try {
        $packageManager = if ($Name -in @('portal', 'market', 'sky')) { 'npm' } else { 'pnpm' }
        if (-not (Get-Command $packageManager -ErrorAction SilentlyContinue)) {
            throw "$packageManager is required. Install it and retry."
        }
        $previousCi = $env:CI
        try {
            $env:CI = 'true'
            if ($Name -in @('portal', 'market', 'sky')) {
                npm ci
            } else {
                pnpm install --frozen-lockfile
            }
            $installExitCode = $LASTEXITCODE
        }
        finally {
            $env:CI = $previousCi
        }
        if ($installExitCode -ne 0) { throw "$packageManager install failed for ifs-$Name" }

        if ($Name -in @('portal', 'sky')) {
            npm run typecheck
        }
        if ($LASTEXITCODE -ne 0) { throw "Type check failed for ifs-$Name" }

        if ($Name -eq 'admin') {
            pnpm run build:prod
        } elseif ($Name -in @('portal', 'sky')) {
            npm run build
        } elseif ($Name -eq 'market') {
            npm run build:h5
        } elseif ($Name -eq 'ledger') {
            pnpm run build:h5
        } else {
            pnpm run build
        }
        if ($LASTEXITCODE -ne 0) { throw "Build failed for ifs-$Name" }

        $distDir = if ($Name -in @('ledger', 'market')) {
            Join-Path $projectDir 'dist/build/h5'
        } else {
            Join-Path $projectDir 'dist'
        }
        if (-not (Test-Path (Join-Path $distDir 'index.html'))) {
            throw "Build output is missing: $distDir/index.html"
        }

        $archivePath = Join-Path $projectDir "ifs-$Name.zip"
        if (Test-Path $archivePath) { Remove-Item -LiteralPath $archivePath -Force }
        Add-Type -AssemblyName System.IO.Compression
        $archiveStream = [System.IO.File]::Open($archivePath, [System.IO.FileMode]::CreateNew)
        $archive = [System.IO.Compression.ZipArchive]::new(
            $archiveStream,
            [System.IO.Compression.ZipArchiveMode]::Create
        )
        try {
            $rootPrefix = $distDir.TrimEnd([System.IO.Path]::DirectorySeparatorChar) + [System.IO.Path]::DirectorySeparatorChar
            Get-ChildItem -LiteralPath $distDir -Recurse -File -Force | ForEach-Object {
                $entryName = $_.FullName.Substring($rootPrefix.Length).Replace('\', '/')
                $entry = $archive.CreateEntry($entryName, [System.IO.Compression.CompressionLevel]::Optimal)
                $sourceStream = $_.OpenRead()
                $entryStream = $entry.Open()
                try {
                    $sourceStream.CopyTo($entryStream)
                }
                finally {
                    $entryStream.Dispose()
                    $sourceStream.Dispose()
                }
            }
        }
        finally {
            $archive.Dispose()
            $archiveStream.Dispose()
        }
        Write-Host "Packaged: $archivePath"
    }
    finally {
        Pop-Location
    }
}

if ($Target -eq 'all' -or $Target -eq 'admin') { Build-Frontend 'admin' }
if ($Target -eq 'all' -or $Target -eq 'portal') { Build-Frontend 'portal' }
if ($Target -eq 'all' -or $Target -eq 'ledger') { Build-Frontend 'ledger' }
if ($Target -eq 'all' -or $Target -eq 'market') { Build-Frontend 'market' }

if ($Target -eq 'all' -or $Target -eq 'sky') { Build-Frontend 'sky' }
