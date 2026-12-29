#Requires -Version 7.0
# Restores the initial Seelen settings. Archives the current profile locally first.
[CmdletBinding(SupportsShouldProcess)]
param()
$ErrorActionPreference='Stop'
. "$PSScriptRoot\source\Focus.ps1"
$root=[IO.Path]::GetFullPath("$env:APPDATA\com.seelen.seelen-ui")
$homeDir=[IO.Path]::GetFullPath("$env:LOCALAPPDATA\SelenaDusk")
$original=Join-Path $homeDir 'Original'
$saved=Join-Path $homeDir ('BeforeRestore-'+(Get-Date -Format 'yyyyMMdd-HHmmss-fff'))
$files=[ordered]@{'settings.json'='settings.json';'settings_shortcuts.json'='settings_shortcuts.json';'weg.yml'='data\seelen-weg\state.yml'}
foreach($entry in $files.GetEnumerator()){
    if(!(Test-Path -LiteralPath "$original\$($entry.Key)" -PathType Leaf)){throw "Missing original $($entry.Key)"}
}
$focus=Get-Content "$original\focus.json" -Raw | ConvertFrom-Json
$old=Get-Content "$original\settings.json" -Raw | ConvertFrom-Json
if (!$old.byWidget.'@seelen/weg'){throw 'Backup cannot be read as a Seelen profile.'}
$dirs=@('widgets\selena-dusk-keys','widgets\selena-dusk-overview','themes\selena-dusk','plugins\selena-dusk-star','plugins\selena-dusk-clock','plugins\selena-dusk-power')
$dirs+=@('widgets\selena-dusk-desktop','widgets\selena-dusk-sidebar','wallpapers\selena-dusk','plugins\selena-dusk-sound','plugins\selena-dusk-network','plugins\selena-dusk-bluetooth')
$plans=@()
foreach($rel in $dirs){
    $path=Join-Path $root $rel
    if(!(Test-Path -LiteralPath $path)){continue}
    $item=Get-Item -LiteralPath $path
    $dest=[IO.Path]::GetFullPath((Join-Path $saved $rel))
    if(!$item.PSIsContainer -or $item.FullName -ne $path -or $item.LinkType -or $item.Parent.LinkType -or
       !$item.FullName.StartsWith($root+'\',[StringComparison]::OrdinalIgnoreCase) -or
       !$dest.StartsWith($saved+'\',[StringComparison]::OrdinalIgnoreCase)){throw "Unexpected resource path $path"}
    $plans+=@{From=$item.FullName;To=$dest}
}
if(!$plans.Count){throw 'The Dusk resources are already removed.'}
$cli=Join-Path (Split-Path (Get-Process seelen-ui | Select-Object -First 1).Path) 'slu.exe'
if(!$PSCmdlet.ShouldProcess($root,'Back up current settings, restore the original settings and pointer focus, and restart Seelen')){return}
New-Item -ItemType Directory -Path $saved | Out-Null
foreach($entry in $files.GetEnumerator()){
    Copy-Item -LiteralPath "$root\$($entry.Value)" -Destination "$saved\$($entry.Key)"
}
Get-DuskFocus|ConvertTo-Json|Set-Content "$saved\focus.json"
foreach($task in $plans){
    New-Item -ItemType Directory -Path (Split-Path $task.To) -Force | Out-Null
    Move-Item -LiteralPath $task.From -Destination $task.To
}
Start-Sleep -Seconds 2
foreach($entry in $files.GetEnumerator()){
    Copy-Item -LiteralPath "$original\$($entry.Key)" -Destination "$root\$($entry.Value)" -Force
}
Set-DuskFocus $focus
& $cli restart
Write-Output "Original settings restored. The previous profile is in $saved. Extra workspaces were kept to protect open windows."
