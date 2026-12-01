# Restore the original Enyo 1.0 tree for a fresh checkout. Never overwrite local changes.
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$vendor = Join-Path $root 'src\main\webapp\enyo'
$entry = Join-Path $vendor 'framework\enyo.js'
$revision = 'a34a6e0b90d4c4dee56b5bcacd0e93010a9acba8'
if (Test-Path $entry) { Write-Host "Enyo already present: $vendor"; exit 0 }
if (Test-Path $vendor) { throw "Enyo directory exists but is incomplete. Inspect it before restoring." }
git clone https://github.com/enyojs/enyo-1.0.git $vendor
if ($LASTEXITCODE -ne 0) { throw 'Enyo clone failed' }
git -C $vendor checkout --detach $revision
if ($LASTEXITCODE -ne 0) { throw 'Enyo checkout failed' }
if (!(Test-Path $entry)) { throw 'Enyo entry point not found' }
Write-Host "Enyo restored: $revision"
