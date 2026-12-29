#Requires -Version 7.0
# Read-only verification. This checks Seelen's most recent resolved binding
# table, not a file of desired settings. It never simulates keyboard input.
param([switch]$PermissionsOnly)
$ErrorActionPreference='Stop'
$dir="$env:APPDATA\com.seelen.seelen-ui"

function Test-DuskPermissions {
    $path=Join-Path $dir 'permissions.json'
    $saved=@{}
    if(Test-Path -LiteralPath $path){
        $saved=Get-Content -LiteralPath $path -Raw | ConvertFrom-Json -AsHashtable
        if($saved -isnot [System.Collections.IDictionary]){throw "Invalid permission data in $path"}
    }
    Write-Output "Saved Seelen decisions in $path"
    $features=[ordered]@{
        '@dusk/keys'=@{run='Start window dragging and reload dock shortcuts'}
        '@dusk/overview'=[ordered]@{
            manage_app_windows='Move dragged windows and focus search results'
            open_file='Launch an app from search'
        }
        '@seelen/weg'=[ordered]@{
            manage_app_windows='Control windows from the custom dock'
            modify_configuration='Pin items to the dock'
        }
    }
    foreach($id in $features.Keys){
        foreach($key in $features[$id].Keys){
            $decision=$saved[$id].$key
            if(!$decision){$decision='undecided'}
            Write-Output ("{0,-10} {1} {2} - {3}" -f $decision,$id,$key,$features[$id][$key])
        }
    }
    foreach($id in $saved.Keys){
        if($id -like '@dusk/*' -or $id -eq '@seelen/weg'){
            foreach($key in $saved[$id].Keys){
                if(!$features[$id] -or !$features[$id].Contains($key)){
                    Write-Output ("{0,-10} {1} {2} - Additional decision" -f $saved[$id][$key],$id,$key)
                }
            }
        }
    }
    if($saved['@dusk/keys'].run -ne 'allowed'){throw 'Dusk Dock Shortcuts cannot reload automatically.'}
}

Test-DuskPermissions
if($PermissionsOnly){return}
. "$PSScriptRoot\source\Focus.ps1"
$logDir="$env:LOCALAPPDATA\com.seelen.seelen-ui\logs"
$cache="$env:LOCALAPPDATA\Packages\Seelen.SeelenUI_p6yyn03m1894e\LocalCache\Local\com.seelen.seelen-ui"
$app=Get-Process seelen-ui | Select-Object -First 1
if(!$app){throw 'Seelen is not running.'}
$lines=Get-Content "$logDir\SLU Service.log" -Encoding utf8 -Tail 16000
$record=$lines | Where-Object { $_.Contains('Processing action: SetShortcuts(') } | Select-Object -Last 1
if (!$record) {throw 'No shortcut table found in Seelen service log. Check again after restarting Seelen.'}
$ts=[datetime]::ParseExact($record.Substring(0,22),'[yyyy-MM-dd][HH:mm:ss]',[Globalization.CultureInfo]::InvariantCulture)
if ($ts -lt $app.StartTime.AddSeconds(-2)) {throw 'Latest shortcut record is from before Seelen started.'}
function Get-DuskChord([string[]]$keys) {
    return (($keys | ForEach-Object { $_ -replace '^Digit([0-9])$','$1' } | Sort-Object) -join '+').ToLowerInvariant()
}
$resolved=@{}
foreach($m in [regex]::Matches($record,'ResolvedShortcut \{ command: (\[.+?\]), keys: (\[.+?\]) \}')) {
    $cmd=($m.Groups[1].Value|ConvertFrom-Json) -join ' '
    $chord=Get-DuskChord ($m.Groups[2].Value|ConvertFrom-Json)
    if($resolved.ContainsKey($chord)){throw "A duplicate shortcut remains on $chord"}
    $resolved[$chord]=$cmd
}
function Test-DuskChord([string]$keys,[string]$command) {
    $chord=Get-DuskChord ($keys -split '[+]')
    if ($resolved[$chord] -ne $command) {throw "Unexpected binding for $keys. Expected $command. Try Win+Shift+F12 and check again."}
}
foreach ($j in 0..9) {
    $key=($j+1)%10
    Test-DuskChord "Win+$key" "vd switch-to $j"
    Test-DuskChord "Win+Shift+$key" "vd move-to $j"
    Test-DuskChord "Win+Ctrl+Alt+$key" "vd send-to $j"
    if($j -ge 5) {
        Test-DuskChord "Ctrl+Win+$($j-4)" "vd switch-to $j"
        Test-DuskChord "Ctrl+Win+Shift+$($j-4)" "vd move-to $j"
    }
}
foreach($j in 0..4) { Test-DuskChord "Win+$(@('E','W','T','C','Z')[$j])" "weg foreground-or-run-app $j" }
Test-DuskChord 'Win+O' 'widget trigger @dusk/overview'
Test-DuskChord 'Win' 'widget trigger @dusk/overview'
Test-DuskChord 'Win+Tab' 'widget trigger @dusk/overview'
Test-DuskChord 'Win+Shift+P' 'widget trigger @seelen/power-menu'
Test-DuskChord 'Win+Shift+F12' "resource load widget $dir\widgets\selena-dusk-keys\Dock"
$tail=$lines[([array]::LastIndexOf($lines,$record))..($lines.Count-1)]
if ($tail -match 'HotKeyAlreadyRegistered|Failed to parse shortcut'){throw 'Seelen reported a registration failure after the latest reload.'}
Write-Output "PASS   50 expected bindings. No duplicates in the latest table of $($resolved.Count) shortcuts."
$cfg=Get-Content "$dir\settings.json" -Raw | ConvertFrom-Json
if($cfg.activeThemes[-1] -ne '@dusk/selena' -or $cfg.byWidget.'@seelen/weg'.position -ne 'Left'){throw 'Dusk is not the active left-dock profile.'}
if(!$cfg.byWidget.'@dusk/sidebar'.enabled -or $cfg.byWidget.'@seelen/weg'.hideMode -ne 'Always' -or
   !(Test-Path "$dir\widgets\selena-dusk-sidebar\sidebar.js")){
    throw 'The Dusk workspace sidebar is not configured.'
}
foreach($display in $cfg.monitorsV3.PSObject.Properties){
    if($display.Value.byWidget.'@seelen/weg'.enabled -ne $false){
        throw 'A display still has a native dock window. Reapply the profile for newly added displays.'
    }
}
$items=Select-String -Path "$dir\data\seelen-weg\state.yml" -Pattern '^  displayName:'
if($items.Count -lt 2 -or $items[1].Line -notmatch 'displayName: Zen$'){throw 'Dock slot two is no longer Zen.'}
Write-Output 'PASS   Workspace sidebar, native dock windows disabled and Zen in slot two.'
$dockState=[IO.File]::ReadAllText("$dir\data\seelen-weg\state.yml")
foreach($id in 'star','sound','network','bluetooth','power','clock'){
    if([regex]::Matches($dockState,"@dusk/$id\b").Count -ne 1){throw "Missing or duplicate $id in the dock."}
}
$wall=$cfg.byWidget.'@seelen/wallpaper-manager'
$collection=@($cfg.wallpaperCollections|Where-Object {$_.id -eq $wall.defaultCollection})
if(!$cfg.byWidget.'@dusk/desktop'.enabled -or !$wall.enabled -or $collection.Count -ne 1 -or
   $collection[0].wallpapers -notcontains '@dusk/ribbons' -or !(Test-Path "$dir\wallpapers\selena-dusk\dusk.png")){
   throw 'The desktop dial or Dusk background is not configured.'
}
Write-Output 'PASS   Sidebar controls, desktop clock and Dusk wallpaper configured.'
$focus=Get-DuskFocus
if($focus.Enabled -ne 1 -or $focus.Raise -ne 0 -or $focus.Delay -ne 120){throw 'Pointer focus differs from the Dusk defaults.'}
Write-Output 'PASS   Windows hover activation, 120 ms, no raise.'
$state=Get-Content "$cache\workspaces2.json" -Raw | ConvertFrom-Json -AsHashtable
$monitors=$state.monitors.GetEnumerator()|Where-Object {$_.Key -notlike 'SIMULATED*' -and $_.Key -in $cfg.monitorsV3.PSObject.Properties.Name}
if(!@($monitors).Count){throw 'No configured displays in the workspace cache.'}
foreach($display in $monitors){
    $rows=$display.Value.workspaces
    if($rows[0].Count -lt 10){throw 'A configured display has fewer than ten workspace columns.'}
    if($display.Value.active_workspace -notin $rows[0].id -and $rows.Count -eq 1){throw 'Cannot find the active workspace.'}
    Write-Output "PASS   Display has $($rows[0].Count) workspace columns."
}
