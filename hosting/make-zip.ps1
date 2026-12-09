# Builds the frontend and packs everything needed for shared hosting into dist\model-agency-hosting.zip.
# Leaves out local secrets and data: api/config.php, uploaded photos, local-admin.txt.
# Usage (from the project root or this folder):  powershell -ExecutionPolicy Bypass -File hosting\make-zip.ps1

$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot

Write-Host 'Build frontend...'
npm --prefix "$root\frontend" run build
if ($LASTEXITCODE -ne 0) { throw 'Build gagal.' }

$dist = Join-Path $root 'dist'
New-Item -ItemType Directory -Force $dist | Out-Null
$zipPath = Join-Path $dist 'model-agency-hosting.zip'
if (Test-Path $zipPath) { Remove-Item $zipPath -Force }

Add-Type -AssemblyName System.IO.Compression, System.IO.Compression.FileSystem
$zip = [IO.Compression.ZipFile]::Open($zipPath, 'Create')
try {
    function Add-Entry([string]$file, [string]$entry) {
        # Forward slashes, so the zip extracts correctly on Linux hosting.
        [void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $file, $entry.Replace('\', '/'), 'Optimal')
    }

    $skip = @('public_html\api\config.php')
    foreach ($dir in 'public_html', 'database') {
        Get-ChildItem (Join-Path $root $dir) -Recurse -File -Force | ForEach-Object {
            $rel = $_.FullName.Substring($root.Length + 1)
            if ($skip -contains $rel) { return }
            if ($rel -like 'public_html\api\storage\uploads\*') { return }
            Add-Entry $_.FullName $rel
        }
    }
    # Empty uploads folder, so it exists after extracting.
    [void]$zip.CreateEntry('public_html/api/storage/uploads/')
    Add-Entry (Join-Path $root 'CARA-UPLOAD.txt') 'CARA-UPLOAD.txt'
} finally {
    $zip.Dispose()
}

$size = [math]::Round((Get-Item $zipPath).Length / 1KB)
Write-Host "Selesai: $zipPath ($size KB)"
