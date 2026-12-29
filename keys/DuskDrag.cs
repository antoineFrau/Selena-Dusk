using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Runtime.InteropServices;
using System.Threading;
using System.Windows.Forms;

// Runs in the signed-in user's session, only while Seelen is running.
public static class DuskDrag {
    delegate IntPtr MouseProc(int code, IntPtr message, IntPtr data);
    static readonly MouseProc callback = Mouse;
    static readonly System.Windows.Forms.Timer timer = new System.Windows.Forms.Timer { Interval=10 };
    [DllImport("user32")] static extern IntPtr SetWindowsHookEx(int type, MouseProc proc, IntPtr module, int thread);
    [DllImport("user32")] static extern bool UnhookWindowsHookEx(IntPtr hook);
    [DllImport("user32")] static extern IntPtr CallNextHookEx(IntPtr hook, int code, IntPtr msg, IntPtr data);
    [DllImport("kernel32")] static extern IntPtr GetModuleHandle(string name);
    [DllImport("user32")] static extern bool SetProcessDpiAwarenessContext(IntPtr context);
    [DllImport("user32")] static extern short GetAsyncKeyState(int key);
    [DllImport("user32")] static extern IntPtr WindowFromPoint(Point point);
    [DllImport("user32")] static extern IntPtr GetAncestor(IntPtr window, int flags);
    [DllImport("user32")] static extern int GetWindowLong(IntPtr window, int index);
    [DllImport("user32")] static extern int GetWindowThreadProcessId(IntPtr window, out int pid);
    [DllImport("user32")] static extern bool GetWindowRect(IntPtr window, out Rect rect);
    [DllImport("user32")] static extern bool SetForegroundWindow(IntPtr window);
    [DllImport("user32")] static extern bool IsZoomed(IntPtr window);
    [DllImport("user32")] static extern bool IsIconic(IntPtr window);
    [DllImport("user32")] static extern bool ShowWindowAsync(IntPtr window, int cmd);
    [DllImport("user32")] static extern bool SetWindowPos(IntPtr window, IntPtr after, int x, int y, int w, int h, int flags);
    [DllImport("user32")] static extern void NotifyWinEvent(uint evt, IntPtr window, int obj, int child);
    const uint MoveSizeStart = 0x000A, MoveSizeEnd = 0x000B;
    [StructLayout(LayoutKind.Sequential)] struct Rect { public int left, top, right, bottom; }

    static IntPtr target;
    static int pid, shell;
    static bool grabbed, pending, restored, suppressWin, moved;
    static Point origin;
    static Rect initial;
    static int dx, dy;
    static long lastWrite;
    static readonly string folder = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData),
        "com.seelen.seelen-ui", "data", "dusk-overview");

    static bool Win() { return GetAsyncKeyState(0x5b)<0 || GetAsyncKeyState(0x5c)<0; }
    static bool Begin(Point p) {
        IntPtr w = GetAncestor(WindowFromPoint(p), 2);
        // Only captioned app windows. Leave the desktop, taskbar, sidebar and popups alone.
        if (w == IntPtr.Zero || (GetWindowLong(w,-16) & 0xc00000) != 0xc00000 ||
            (GetWindowLong(w,-20) & 0x08000080) != 0 || !GetWindowRect(w,out initial)) return false;
        GetWindowThreadProcessId(w,out pid);
        if (pid == shell || pid == 0) return false;
        origin = p;
        dx = p.X-initial.left;
        dy = p.Y-initial.top;
        target = w;
        pending = grabbed = suppressWin = true;
        timer.Start();
        restored = moved = false;
        return true;
    }

    static IntPtr Mouse(int code, IntPtr msg, IntPtr data) {
        if (code >= 0) {
            if (msg.ToInt32() == 0x201) {
                grabbed = false;
                if (Win() && Begin((Point)Marshal.PtrToStructure(data,typeof(Point))))
                    return new IntPtr(1);
            }
            if (msg.ToInt32() == 0x202 && grabbed) {
                grabbed = false;
                return new IntPtr(1);
            }
        }
        return CallNextHookEx(IntPtr.Zero,code,msg,data);
    }

    // Only the grabbed window identity and gesture timing are shared with the overview.
    static void Publish(long now) {
        string path = Path.Combine(folder,"drag.json");
        string prefix = target == IntPtr.Zero ? "" : String.Format("{0:x}_{1:x}_",target.ToInt64(),pid);
        string json = String.Format(@"{{""prefix"":""{0}"",""time"":{1},""win"":{2}}}",prefix,now,suppressWin?"true":"false");
        try {
            File.WriteAllText(path+".tmp",json);
            if (File.Exists(path)) File.Replace(path+".tmp",path,null);
            else File.Move(path+".tmp",path);
        } catch (IOException) { }
        lastWrite = now;
    }

    static void Tick(object sender, EventArgs args) {
        if (!suppressWin && target == IntPtr.Zero) { timer.Stop(); return; }
        long now = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();
        bool changed = pending;
        if (suppressWin && !Win()) { suppressWin = false; changed = true; }
        if (target != IntPtr.Zero) {
            int owner;
            GetWindowThreadProcessId(target,out owner);
            // The swallowed down event never sets the OS left-button state.
            if (owner != pid || !grabbed) {
                if (owner == pid && moved && !IsIconic(target)) {
                    // SetWindowPos skips the native move loop. Report the drop to Seelen
                    // using the destination size so a workspace change isn't a resize.
                    NotifyWinEvent(MoveSizeStart,target,0,0);
                    NotifyWinEvent(MoveSizeEnd,target,0,0);
                }
                target = IntPtr.Zero;
                changed = true;
            } else {
                if (pending) SetForegroundWindow(target);
                Move();
            }
        }
        pending = false;
        if (changed || now-lastWrite>=250) Publish(now);
    }

    static void Move() {
        Point p = Cursor.Position;
        if (IsIconic(target)) return; // Seelen is switching workspaces.
        if (IsZoomed(target)) {
            if (!restored && (Math.Abs(p.X-origin.X)>3 || Math.Abs(p.Y-origin.Y)>3)) {
                restored = true;
                ShowWindowAsync(target,9);
            }
            return;
        }
        Rect r;
        if (!GetWindowRect(target,out r)) return;
        if (restored) {
            dx = dx*(r.right-r.left)/Math.Max(1,initial.right-initial.left);
            dy = dy*(r.bottom-r.top)/Math.Max(1,initial.bottom-initial.top);
            restored = false;
        }
        if (r.left != p.X-dx || r.top != p.Y-dy)
            moved |= SetWindowPos(target,IntPtr.Zero,p.X-dx,p.Y-dy,0,0,0x4015); // async, no resize, reorder or activation
    }

    public static void Run(string script) {
        bool first;
        using (var single = new Mutex(true,@"Local\SelenaDuskDrag",out first)) {
            if (!first) return;
            SetProcessDpiAwarenessContext(new IntPtr(-4));
            Directory.CreateDirectory(folder);
            foreach (var process in Process.GetProcessesByName("seelen-ui"))
                if (process.SessionId == Process.GetCurrentProcess().SessionId) shell = process.Id;
            if (shell == 0) return;
            var host = Process.GetProcessById(shell);
            var hook = SetWindowsHookEx(14,callback,GetModuleHandle(null),0);
            if (hook == IntPtr.Zero) return;
            using (timer)
            using (var lifetime = new System.Windows.Forms.Timer { Interval=500 }) {
                timer.Tick += Tick;
                lifetime.Tick += delegate { if (host.HasExited || !File.Exists(script)) Application.ExitThread(); };
                lifetime.Start();
                try { Application.Run(); }
                finally { UnhookWindowsHookEx(hook); }
            }
        }
    }
}
