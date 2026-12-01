# Restore an exported pinned upstream tree only for older checkouts without vendored Enyo.
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$vendor = Join-Path $root 'src/main/webapp/enyo'
$entry = Join-Path $vendor 'framework/enyo.js'
$bundle = Join-Path $vendor 'framework/build/enyo-build.js'
$revision = 'a34a6e0b90d4c4dee56b5bcacd0e93010a9acba8'
if (Test-Path -LiteralPath $vendor) {
    if (!(Test-Path -LiteralPath $entry) -or !(Test-Path -LiteralPath $bundle)) {
        throw 'Enyo directory exists but is incomplete. Inspect it before restoring.'
    }
    if (Test-Path -LiteralPath (Join-Path $vendor '.git')) {
        $installedRevision = git -C $vendor rev-parse HEAD
        if ($LASTEXITCODE -ne 0 -or $installedRevision -ne $revision) { throw 'Existing nested Enyo repository is not at the pinned revision.' }
        Write-Warning 'Pinned nested clone already exists. Export or remove its Git metadata manually before deployment.'
    } else {
        Write-Host "Enyo source tree already present: $vendor"
    }
    exit 0
}
# Work in a private staging directory, never delete an existing vendor tree on failure.
$staging = Join-Path ([System.IO.Path]::GetTempPath()) ('bru-enyo-' + [guid]::NewGuid().ToString('N'))
try {
    git clone --no-checkout https://github.com/enyojs/enyo-1.0.git $staging
    if ($LASTEXITCODE -ne 0) { throw 'Enyo clone failed' }
    git -C $staging checkout --detach $revision
    if ($LASTEXITCODE -ne 0) { throw 'Enyo checkout failed' }
    $installedRevision = git -C $staging rev-parse HEAD
    if ($LASTEXITCODE -ne 0 -or $installedRevision -ne $revision) { throw 'Enyo revision verification failed' }
    if (!(Test-Path -LiteralPath (Join-Path $staging 'framework/enyo.js')) -or !(Test-Path -LiteralPath (Join-Path $staging 'framework/build/enyo-build.js'))) { throw 'Enyo source or bundle not found' }
    Remove-Item -LiteralPath (Join-Path $staging '.git') -Recurse -Force
    if (Test-Path -LiteralPath $vendor) { throw 'Enyo directory appeared during restoration. Inspect it before retrying.' }
    Move-Item -LiteralPath $staging -Destination $vendor
    Write-Host "Enyo restored: $revision"
} finally {
    if (Test-Path -LiteralPath $staging) { Remove-Item -LiteralPath $staging -Recurse -Force }
}
