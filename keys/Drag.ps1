#Requires -Version 7.0
$ErrorActionPreference='Stop'
Add-Type -Path "$PSScriptRoot\DuskDrag.cs" -ReferencedAssemblies System.Windows.Forms,System.Drawing.Primitives,System.ComponentModel.Primitives,System.Diagnostics.Process,System.Threading,System.Windows.Forms.Primitives
[DuskDrag]::Run($PSCommandPath)
