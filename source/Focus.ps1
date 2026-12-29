# Native per-user Windows pointer tracking. Keep overlapping windows in their existing order.
if (-not ('Dusk.Focus' -as [type])) {
    Add-Type -TypeDefinition @'
using System;
using System.ComponentModel;
using System.Runtime.InteropServices;
namespace Dusk {
    public static class Focus {
        [DllImport("user32.dll", EntryPoint="SystemParametersInfoW", SetLastError=true)]
        static extern bool Read(uint action, uint param, out int value, uint flags);
        [DllImport("user32.dll", EntryPoint="SystemParametersInfoW", SetLastError=true)]
        static extern bool Write(uint action, uint param, IntPtr value, uint flags);
        public static int Get(uint action) {
            int value;
            if (!Read(action, 0, out value, 0)) throw new Win32Exception();
            return value;
        }
        public static void Set(uint action, int value) {
            if (!Write(action, 0, new IntPtr(value), 3)) throw new Win32Exception();
            if (Get(action-1) != value) throw new Exception("Windows did not apply " + action);
        }
    }
}
'@
}
function Get-DuskFocus {
    [PSCustomObject]@{ Enabled=[Dusk.Focus]::Get(0x1000); Raise=[Dusk.Focus]::Get(0x100C); Delay=[Dusk.Focus]::Get(0x2002) }
}
function Set-DuskFocus($Value) {
    [Dusk.Focus]::Set(0x2003,$Value.Delay)
    [Dusk.Focus]::Set(0x100D,$Value.Raise)
    [Dusk.Focus]::Set(0x1001,$Value.Enabled)
}
