# Selena Dusk

Selena Dusk is a Windows desktop profile for [Seelen UI 2.9.0](https://github.com/eythaann/Seelen-UI/tree/v2.9.0) that extends [Selena Hypr](https://seelen.io/resources/MVgV2A34T5K45ui7rd0Iag/selenahypr). It adds a ten-workspace overview, keyboard navigation, app search and an auto-hiding workspace sidebar. Each monitor has its own clock and workspace indicator.

## Install

1. Use the Windows Store version of Seelen UI 2.9.0 with Selena Hypr installed. Start Seelen and make sure its dock has saved a layout.
2. Clone this repository or download and extract the ZIP. The compiled widgets are included.
3. Review [Install.ps1](Install.ps1). It backs up your profile, changes your shortcuts, dock, wallpaper and Windows pointer focus, adds workspaces up to ten per display and restarts Seelen. For **Win+W** to open Zen, place Zen second among the dock's apps before installing.
4. Open PowerShell 7 in the repository folder and run `.\Install.ps1`. When Seelen asks about **Dusk Dock Shortcuts**, the Run permission allows [keys.js](source/keys.js) to load the custom dock bindings through Seelen’s own CLI at startup.
5. After Seelen restarts, run `.\Check.ps1` to verify the bindings. The check expects Zen in slot two. See [Checking and restoring](#checking-and-restoring) for the rollback steps.

## Using the desktop

Hold **Win** to show the sidebar on each display. Release it to hide the sidebar, including in the overview.

The blue circle marks the current workspace. Empty workspaces appear as dots and occupied workspaces show the first app’s icon. Click a workspace to switch, the stacked clock to open the calendar, or the speaker to open audio controls.

**Tap Win or press Win+Tab** to open the overview on the display under your pointer. The two rows of five workspaces and the search bar appear together over your apps. The highlighted workspace starts where you are. Use the arrow keys, then press **Enter** to switch. **Esc** cancels. Tap Win again to toggle the overview off.

For example, from workspace 1, press **↓**, **→**, **Enter** to switch to workspace 7. A small blue line marks your starting workspace while you choose another. You can also click a tile directly.

## Shortcuts

**Hold Win and drag with the left mouse button** anywhere inside a regular app window. While holding both, press a number to take the window to that workspace. For example, press **3** to switch to workspace 3, then release the mouse to drop the window. Maximized windows restore when you start moving. When you release the mouse, Seelen snaps tiled windows into the current workspace layout alongside the other apps. Floating windows keep their free position.

| Keys | Action |
| --- | --- |
| Win+1 … 9, Win+0 | Switch the display under the pointer to a workspace from 1 to 10. |
| Win+Shift+digit | Move the focused window and follow it. |
| Ctrl+Alt+Win+digit | Send the focused window without following it. |
| Ctrl+Win+1 … 5 | Switch to 6 … 10. Add Shift to move and follow. |
| Win+W | Use the second dock app. If it already has focus, Seelen minimizes it. |
| Win+E, Win+T, Win+C, Win+Z | Use dock positions 1, 3, 4 and 5. |
| Win+Shift+P | Show Seelen’s power menu on the primary display. Esc cancels it. |
| Win, Win+Tab, Win+O | Toggle Dusk Overview. The star on the sidebar opens it too. |
| ← ↑ ↓ → | Move the highlight in the grid when search is empty. Home and End select the first and last tiles. |
| Enter | Open the highlighted workspace or search result. |
| Esc | Clear a search or dismiss the overview. |
| Win+Shift+F12 | Reload the editable dock bindings if an update or widget change brings back the dock shortcuts. |

The number row uses 0 for 10. Each connected display has ten columns in its existing row. The overview lays out the first ten columns of the current row in two visual rows of five. Windows and workspace names remain local to the display. Seelen directs move and send commands to the focused window’s display.

**Pointer focus** uses Windows active window tracking with a 120 ms delay. It leaves overlapping windows in their existing stacking order. The upper toolbar appears when the pointer reaches the top edge. The previous animated wallpaper is still installed. You can select it in Seelen’s wallpaper settings.

## Inside the overview

- Type an app name, window title, workspace number or arithmetic such as `(15 + 3) / 2`. Use ↑ and ↓ to select a result, then Enter. Esc clears the search first, then dismisses the overview.
- The overview dims your current windows so you can still see them behind the controls. Click the clock to open the calendar. The badges show day and month.
- Hold **Win** to see background apps directly in the sidebar. Double-click Discord to restore it or right-click an icon for its menu. Scroll over the icons if they don’t all fit. Only apps with tray icons appear here. The **⌃** beside overview search also opens the system tray.
- The preview grid uses Seelen’s latest cached images and app icons. Some apps block previews, especially when minimized. Each workspace shows up to six previews.

## Why the keys work

Seelen’s app menu and workspace viewer reserve Win and Win+Tab. This profile disables those two built-in views so Dusk can use both keys. Use Ctrl+Esc for the Windows Start menu. Dusk supports switching and searching. The built-in viewer’s drag, rename and workspace editing tools are unavailable while that viewer is disabled.

Seelen UI 2.9.0 gives the [stock dock](https://github.com/eythaann/Seelen-UI/blob/v2.9.0/src/static/widgets/weg/metadata.yml) read-only number shortcuts. The [shortcut resolver](https://github.com/eythaann/Seelen-UI/blob/v2.9.0/libs/core/src/state/settings/shortcuts.rs) ignores saved widget overrides on read-only declarations and processes widget shortcuts first. The service logged duplicate registrations. There was a second issue with only five workspaces per display.

Dusk Dock Shortcuts uses the installed Seelen CLI to load a local copy of the dock declaration. This copy clears the ten default chords and makes those actions editable. The internal dock implementation, original installed files, Windows taskbar policy and keyboard service stay intact. The profile keeps the launcher enabled globally and turns off its window on each configured display. This preserves the saved letter bindings without a transparent dock covering apps. If you connect a new display, disable the dock for that display in Seelen settings. Moving Zen from slot 2 changes what Win+W launches.

**After startup** allow a few seconds for the widget to load. The service may log a conflict before the corrected table arrives. If necessary use Win+Shift+F12. The shortcut widget needs Seelen’s saved permission to run the CLI automatically. Its source is in [keys.js](source/keys.js). The native dock and the overview can ask separately when you first use an action such as opening a shortcut or focusing a window.

## Checking and restoring

Run [Check.ps1](Check.ps1) with PowerShell 7 while Seelen is running. It checks 50 expected bindings against the latest service registration, plus workspace counts, pointer focus, dock controls, clock, wallpaper selection and saved permissions. It does not simulate input.

Run `.\Check.ps1 -PermissionsOnly` to see saved decisions without triggering prompts. [Seelen 2.9.0](https://github.com/eythaann/Seelen-UI/blob/v2.9.0/src/background/widgets/permissions.rs) remembers Yes and No separately for each widget and permission. An undecided action can prompt on first use. Only the startup reload requires an allowed decision for the check to pass.

| Widget | Action | Permission |
| --- | --- | --- |
| Dusk Dock Shortcuts | Reload dock bindings through Seelen's CLI at startup | `run` |
| Dusk Overview | Select an existing window in search | `manage_app_windows` |
| Dusk Overview | Select an installed app in search | `open_file` |
| Custom dock | Focus, minimize or close a window | `manage_app_windows` |
| Custom dock | Pin an item | `modify_configuration` |

Review only the actions you use. Other actions can have separate prompts, such as force-quitting a process. The check lists additional saved decisions for Dusk and the dock. If the same widget requests the same permission twice, compare the report just after answering and after the next restart. Seelen can discard decisions when it detects a widget was removed. Review decisions in Seelen settings.

[Restore.ps1](Restore.ps1) first saves the current profile locally. It restores the original Seelen settings, shortcuts, dock contents and Windows pointer settings, archives the Dusk resources and restarts Seelen. This also reverts subsequent changes to those settings. It leaves additional workspaces in place to protect any windows you have moved there. You can remove empty ones with Win+Tab.

The installer stores your original profile under `%LOCALAPPDATA%\SelenaDusk\Original`. Keep that folder if you want to roll back. Personal settings and window previews stay on your computer.

```powershell
# In the Selena-Dusk folder, with PowerShell 7
.\Check.ps1
.\Restore.ps1 -WhatIf
# Run only to roll back
.\Restore.ps1
```

## Editing and rebuilding

The base is the installed [Selena Hypr theme by Luraph](https://seelen.io/resources/MVgV2A34T5K45ui7rd0Iag/selenahypr). Keep it enabled between the default theme and Selena Dusk. The Dusk styles extend its CSS variables. The overview is an independent Windows implementation inspired by [end-4’s dots-hyprland](https://github.com/end-4/dots-hyprland). The [wallpaper](overview/dusk.png) is an original generated asset.

| Location | Edit |
| --- | --- |
| [theme](theme) | The palette and Seelen widget styles |
| [overview](overview) | Overlay HTML, CSS, artwork and shortcuts |
| [source/overview.js](source/overview.js) and [navigation.js](source/navigation.js) | Workspace grid, arrow keys, launcher and system tray shortcut |
| [desktop](desktop), [wallpaper](wallpaper) and [source/clock.js](source/clock.js) | Per-monitor clock, Seelen wallpaper declaration and shared dial logic |
| [keys/metadata.yml](keys/metadata.yml) | Power and extended number shortcuts |
| [plugins](plugins) | Star, sound, network, Bluetooth, clock and power in the dock |
| [Install.ps1](Install.ps1) | Windows focus delay, dock size and spacing, workspace assignments |

The installer targets the Windows Store distribution of Seelen UI 2.9.0. Review the dock declaration and paths before adapting it to another version. Reinstalling reapplies these choices and preserves the first backup. Use `-NoProvision` to skip adding any missing workspaces.

```powershell
# Only needed after changes to the JavaScript sources, with Node 24 and pnpm 11
Set-Location source
pnpm install --frozen-lockfile --ignore-scripts --config.node-linker=hoisted
node build.mjs
node test.mjs
Set-Location ..
.\Install.ps1 -NoProvision
```

The packaged JavaScript uses [@seelen-ui/lib 2.9.0](https://github.com/eythaann/Seelen-UI/tree/v2.9.0/libs/core) and Tauri. The [widget sources and dependency lockfile](source) and [third-party license notices](licenses) are included. The installer builds the edited dock metadata from your own copy of Seelen.

Dusk Dock Shortcuts also starts [Drag.ps1](keys/Drag.ps1) using the PowerShell 7 path saved at install time. If that path changes, rerun the installer. The [mouse hook](keys/DuskDrag.cs) runs as your user until Seelen exits or Dusk is removed. It shares the grabbed window and process IDs, a timestamp and gesture state with Dusk Overview through `data/dusk-overview/drag.json`. The overview uses its window management permission to move the window. Elevated apps and borderless windows may not respond to dragging.
