#Requires -Version 7.0
[CmdletBinding()]
param([switch]$StageOnly,[switch]$NoProvision)
$ErrorActionPreference='Stop'
$root = Join-Path $env:APPDATA 'com.seelen.seelen-ui'
$homeDir = Join-Path $env:LOCALAPPDATA 'SelenaDusk'
$original = Join-Path $homeDir 'Original'
$baseId = '315815d8-0df8-4f92-b8e6-e8bbaddd086a'
$process = Get-Process -Name seelen-ui -ErrorAction Stop | Select-Object -First 1
$appDir = Split-Path $process.Path
$cli = Join-Path $appDir 'slu.exe'
if ((& $cli --version) -notmatch '2\.9\.0$') { throw 'Check compatibility before running this version of the installer. It targets Seelen UI 2.9.0.' }
if (!(Test-Path -LiteralPath "$root\themes\$baseId.slu")) { throw 'Install Selena Hypr from Seelen first.' }
foreach($name in 'overview','desktop','keys','setup','sidebar'){
    if (!(Test-Path -LiteralPath "$PSScriptRoot\$name\$name.js")) { throw 'The packaged widgets are missing. Run the build first.' }
}
. "$PSScriptRoot\source\Focus.ps1"
New-Item -ItemType Directory -Force $original | Out-Null
$settings = "$root\settings.json"
$shortcuts = "$root\settings_shortcuts.json"
$bar = "$root\data\seelen-fancy-toolbar\state.yml"
$weg = "$root\data\seelen-weg\state.yml"
$cache = "$env:LOCALAPPDATA\Packages\Seelen.SeelenUI_p6yyn03m1894e\LocalCache\Local\com.seelen.seelen-ui\workspaces2.json"
function Save-DuskOriginal($file,$name) {
    if ((Test-Path -LiteralPath $file) -and !(Test-Path -LiteralPath "$original\$name")) {
        Copy-Item -LiteralPath $file -Destination "$original\$name"
    }
}
Save-DuskOriginal $settings 'settings.json'
Save-DuskOriginal $shortcuts 'settings_shortcuts.json'
Save-DuskOriginal $bar 'toolbar.yml'
Save-DuskOriginal $weg 'weg.yml'
Save-DuskOriginal $cache 'workspaces2.json'
if (!(Test-Path "$original\focus.json")) { Get-DuskFocus | ConvertTo-Json | Set-Content "$original\focus.json" -Encoding utf8 }
function Write-DuskText([string]$file,[string]$value){
    $temp=$file+'.dusk-tmp'
    [IO.File]::WriteAllText($temp,$value,[Text.UTF8Encoding]::new($false))
    [IO.File]::Move($temp,$file,$true)
}
function Copy-DuskTree([string]$from,[string]$target) {
    New-Item -ItemType Directory -Force $target | Out-Null
    Copy-Item -Path "$from\*" -Recurse -Destination $target -Force
}
$kw = "$root\widgets\selena-dusk-keys"
$og = "$root\widgets\selena-dusk-overview"
$th = "$root\themes\selena-dusk"
$source = "$appDir\static\widgets\weg"
$manifest = [IO.File]::ReadAllText("$source\metadata.yml")
if ([regex]::Matches($manifest,'(?m)^  - id: weg-launch-\d\s*$').Count -ne 10) { throw 'Unexpected dock manifest' }
$manifest=$manifest -replace 'defaultKeys: \["Win", "[0-9]"\](\r?\n    readonly: )true','defaultKeys: []${1}false'
if ([regex]::Matches($manifest,'defaultKeys: \[\]').Count -ne 10) { throw 'Dock declaration changed. Review before installing.' }
Copy-DuskTree "$PSScriptRoot\theme" $th
foreach ($target in 'toolbar','dock','wm','workspaces','power') {
    $palette=[IO.File]::ReadAllText("$th\palette.css")
    Write-DuskText "$th\$target.css" ($palette+[Environment]::NewLine+[IO.File]::ReadAllText("$PSScriptRoot\theme\$target.css"))
}
foreach($id in 'clock','star','power','sound','network','bluetooth'){Copy-DuskTree "$PSScriptRoot\plugins\$id" "$root\plugins\selena-dusk-$id"}
Copy-DuskTree "$PSScriptRoot\desktop" "$root\widgets\selena-dusk-desktop"
Copy-DuskTree "$PSScriptRoot\sidebar" "$root\widgets\selena-dusk-sidebar"
$wallDir="$root\wallpapers\selena-dusk"
New-Item -ItemType Directory -Force $wallDir | Out-Null
Copy-Item -LiteralPath "$PSScriptRoot\overview\dusk.png" -Destination $wallDir -Force
Copy-DuskTree "$PSScriptRoot\wallpaper" $wallDir
Copy-DuskTree "$PSScriptRoot\overview" $og
. "$PSScriptRoot\source\Drag.ps1"
Copy-DuskTree "$PSScriptRoot\keys" $kw
Set-DuskRuntime $kw
Copy-DuskTree "$source\i18n" "$kw\Dock\i18n"
Write-DuskText "$kw\Dock\metadata.yml" $manifest
$shortcut=[IO.File]::ReadAllText("$PSScriptRoot\keys\metadata.yml").TrimEnd()
$repair=@{
    id='dusk-reload-dock'
    label='Reload editable dock shortcuts'
    command=@('resource','load','widget',"$kw\Dock")
    defaultKeys=@('Win','Shift','F12')
}
Write-DuskText "$kw\metadata.yml" ($shortcut+[Environment]::NewLine+'  - '+($repair | ConvertTo-Json -Compress)+[Environment]::NewLine)
Start-Sleep -Seconds 2
if (!$NoProvision) {
    # Never edit workspaces2.json. The setup widget returns to the previous workspaces.
    & $cli resource load widget "$PSScriptRoot\setup"
    Start-Sleep -Seconds 12
    & $cli resource unload widget "$PSScriptRoot\setup"
}
& $cli resource load widget "$kw\Dock"
Start-Sleep -Seconds 2
$config=Get-Content $settings -Raw -Encoding utf8 | ConvertFrom-Json -AsHashtable
$config.activeThemes=@($config.activeThemes | Where-Object {$_ -ne '@dusk/selena' -and $_ -ne $baseId}) + @($baseId,'@dusk/selena')
$widgets=$config.byWidget
$widgets.Remove('@dusk/setup')
foreach($id in '@dusk/keys','@dusk/overview','@dusk/desktop','@dusk/sidebar'){
    if (!$widgets.Contains($id)){$widgets[$id]=@{}}
    $widgets[$id]['enabled']=$true
}
# The built-in app and workspace views have read-only Win and Win+Tab declarations.
# Disabling those two views releases their bindings to the Dusk widget.
foreach($id in '@seelen/apps-menu','@seelen/workspaces-viewer'){
    if (!$widgets.Contains($id)){$widgets[$id]=@{}}
    $widgets[$id]['enabled']=$false
}
$collection='6d58deef-c45a-4f4a-9c33-a481854bddf6'
$config.wallpaperCollections=@($config.wallpaperCollections | Where-Object {$_ -and $_.id -ne $collection})+@(
    @{id=$collection;name='Dusk Ribbons';hidden=$false;wallpapers=@('@dusk/ribbons')}
)
$widgets['@seelen/wallpaper-manager'].enabled=$true
$widgets['@seelen/wallpaper-manager'].defaultCollection=$collection
$dock=$widgets['@seelen/weg']
$dock.enabled=$true
$dock.position='Left'
$dock.mode='FullWidth'
# Keep global launcher bindings but never create an invisible taskbar webview.
. "$PSScriptRoot\source\Sidebar.ps1"
Set-DuskSidebar $config
$dock.size=32
$dock.spaceBetweenItems=4
$dock.margin=5
$dock.padding=6
if(!$dock['$shortcuts']){$dock['$shortcuts']=@{}}
foreach($j in 0..4){
    $letter=@('E','W','T','C','Z')[$j]
    $dock['$shortcuts']["weg-launch-$j"]=@('Win',$letter)
}
$tb=$widgets['@seelen/fancy-toolbar']
$tb.hideMode='Always'
$tb.showOnShellFocus=$false
$tb.delayToShow=140
$tb.delayToHide=450
$config.dateFormat='ddd D MMM, HH:mm'
$bindings=Get-Content $shortcuts -Raw -Encoding utf8 | ConvertFrom-Json -AsHashtable
$bindings.enabled=$true
foreach($j in 0..9){
    $n=($j+1)%10
    $k='Digit'+(($j%5)+1)
    $prefix=if($j -lt 5){@('Win')}else{@('Ctrl','Win')}
    $bindings.shortcuts["vd-switch-to-$j"]=@($prefix)+$k
    $bindings.shortcuts["vd-move-to-$j"]=@($prefix)+@('Shift',$k)
    $bindings.shortcuts["vd-send-to-$j"]=@('Ctrl','Alt','Win',"Digit$n")
}
$state=[IO.File]::ReadAllText($weg)
foreach($entry in @(@('left','star'),@('right','power'),@('right','clock'),@('right','bluetooth'),@('right','network'),@('right','sound'))){
    $slot=$entry[0];$name=$entry[1]
    if(!$state.Contains("@dusk/$name")){
        $line="- type: Plugin`n  id: $([guid]::NewGuid())`n  plugin: '@dusk/$name'`n"
        $state=$state -replace "(?m)^${slot}:\r?\n", ($slot+":`n"+$line)
    }
}
Write-DuskText $weg $state
Write-DuskText $shortcuts ($bindings | ConvertTo-Json -Depth 100)
Write-DuskText $settings ($config | ConvertTo-Json -Depth 100)
Set-DuskFocus @{Enabled=1; Raise=0; Delay=120}
if (!$StageOnly) {
    & $cli restart
    Start-Sleep -Seconds 8
    $current=Get-Process -Name seelen-ui | Select-Object -First 1
    if(!$current -or $current.Id -eq $process.Id){throw 'Seelen restart not confirmed'}
    $log="$env:LOCALAPPDATA\com.seelen.seelen-ui\logs\SLU Service.log"
    $loaded=Get-Content -LiteralPath $log -Tail 160 | Where-Object {$_ -match 'Processing action: SetShortcuts'} | Select-Object -Last 1
    if($loaded -notmatch 'foreground-or-run-app", "1"\], keys: \["Win", "W"\]'){
        & $cli resource load widget "$kw\Dock"
    }
}
Write-Output "Original profile retained in $original"
