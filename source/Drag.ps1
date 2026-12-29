# Use the same PowerShell 7 installation as the installer, without searching PATH.
function Set-DuskRuntime([string]$Directory) {
    $runtime=Join-Path $PSHOME 'pwsh.exe'
    if (!(Test-Path -LiteralPath $runtime)) { throw 'PowerShell 7 executable missing.' }
    $path=Join-Path $Directory 'keys.js'
    $js=[IO.File]::ReadAllText($path)
    $runtimeJson=ConvertTo-Json $runtime -Compress
    [IO.File]::WriteAllText($path,$js.Replace('"__DUSK_PWSH__"',$runtimeJson))
}
