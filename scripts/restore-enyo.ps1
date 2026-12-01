# Restore the *patched* Enyo tree from this checkout's HEAD, not upstream Enyo.
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$relative = 'src/main/webapp/enyo'
$vendor = Join-Path $root $relative
function Assert-EnyoTree([string]$tree) {
    $entry = Join-Path $tree 'framework/enyo.js'
    $bundle = Join-Path $tree 'framework/build/enyo-build.js'
    $button = Join-Path $tree 'framework/source/base/controls/CustomButton.js'
    $control = Join-Path $tree 'framework/source/dom/Control.js'
    foreach ($file in @($entry, $bundle, $button, $control)) {
        if (!(Test-Path -LiteralPath $file -PathType Leaf)) { throw "Enyo tree incomplete: $file" }
    }
    if (!(Select-String -LiteralPath $button -SimpleMatch 'enyo.MotionButton' -Quiet) -or
        !(Select-String -LiteralPath $control -SimpleMatch 'animateNode' -Quiet) -or
        !(Select-String -LiteralPath $bundle -SimpleMatch 'enyo.MotionButton' -Quiet)) {
        throw 'Enyo tree is missing the project patches. Inspect it before restoring.'
    }
    if (Test-Path -LiteralPath (Join-Path $tree '.git')) {
        throw 'Enyo contains nested Git metadata. Preserve it outside the web root before proceeding.'
    }
}
if (Test-Path -LiteralPath $vendor) {
    Assert-EnyoTree $vendor
    Write-Host "Patched Enyo tree already present: $vendor"
    exit 0
}
$staging = Join-Path ([System.IO.Path]::GetTempPath()) ('bru-enyo-' + [guid]::NewGuid().ToString('N'))
try {
    New-Item -ItemType Directory -Path $staging | Out-Null
    $archive = Join-Path $staging 'vendor.zip'
    $expanded = Join-Path $staging 'export'
    git -C $root archive --format=zip "--output=$archive" HEAD -- $relative
    if ($LASTEXITCODE -ne 0) { throw 'HEAD does not contain the patched Enyo tree. Switch to a commit that vendors Enyo.' }
    Expand-Archive -LiteralPath $archive -DestinationPath $expanded
    $exported = Join-Path $expanded $relative
    Assert-EnyoTree $exported
    if (Test-Path -LiteralPath $vendor) { throw 'Enyo appeared during restoration. Existing files will not be overwritten.' }
    Move-Item -LiteralPath $exported -Destination $vendor
    Write-Host 'Patched Enyo restored from HEAD.'
} finally {
    if (Test-Path -LiteralPath $staging) { Remove-Item -LiteralPath $staging -Recurse -Force }
}
