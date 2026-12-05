Add-Type @"
using System;
using System.Threading;
using System.Runtime.InteropServices;

public class VisibleDesktopLauncherKeycloak {
    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
    public struct STARTUPINFO {
        public Int32 cb;
        public string lpReserved;
        public string lpDesktop;
        public string lpTitle;
        public Int32 dwX;
        public Int32 dwY;
        public Int32 dwXSize;
        public Int32 dwYSize;
        public Int32 dwXCountChars;
        public Int32 dwYCountChars;
        public Int32 dwFillAttribute;
        public Int32 dwFlags;
        public Int16 wShowWindow;
        public Int16 cbReserved2;
        public IntPtr lpReserved2;
        public IntPtr hStdInput;
        public IntPtr hStdOutput;
        public IntPtr hStdError;
    }

    [StructLayout(LayoutKind.Sequential)]
    public struct PROCESS_INFORMATION {
        public IntPtr hProcess;
        public IntPtr hThread;
        public Int32 dwProcessId;
        public Int32 dwThreadId;
    }

    [DllImport("user32.dll", SetLastError = true)]
    public static extern IntPtr OpenDesktop(string lpszDesktop, uint dwFlags, bool fInherit, uint dwDesiredAccess);

    [DllImport("user32.dll", SetLastError = true)]
    public static extern bool SetThreadDesktop(IntPtr hDesktop);

    [DllImport("kernel32.dll", SetLastError = true, CharSet = CharSet.Unicode)]
    public static extern bool CreateProcess(
        string lpApplicationName,
        string lpCommandLine,
        IntPtr lpProcessAttributes,
        IntPtr lpThreadAttributes,
        bool bInheritHandles,
        uint dwCreationFlags,
        IntPtr lpEnvironment,
        string lpCurrentDirectory,
        ref STARTUPINFO lpStartupInfo,
        out PROCESS_INFORMATION lpProcessInformation
    );

    public static int LaunchOnUserDesktop(string app, string args) {
        int pid = 0;
        Thread t = new Thread(() => {
            IntPtr hDesk = OpenDesktop("Default", 0, false, 0x01FF);
            if (hDesk == IntPtr.Zero) {
                Console.WriteLine("Failed to open Default desktop: " + Marshal.GetLastWin32Error());
                return;
            }
            if (!SetThreadDesktop(hDesk)) {
                Console.WriteLine("Failed to set thread desktop: " + Marshal.GetLastWin32Error());
                return;
            }
            STARTUPINFO si = new STARTUPINFO();
            si.cb = Marshal.SizeOf(si);
            si.lpDesktop = @"WinSta0\Default";
            PROCESS_INFORMATION pi = new PROCESS_INFORMATION();
            string cmd = "\"" + app + "\" " + args;
            bool ok = CreateProcess(null, cmd, IntPtr.Zero, IntPtr.Zero, false, 0x01000000, IntPtr.Zero, null, ref si, out pi);
            if (!ok) {
                ok = CreateProcess(null, cmd, IntPtr.Zero, IntPtr.Zero, false, 0, IntPtr.Zero, null, ref si, out pi);
            }
            if (!ok) {
                Console.WriteLine("CreateProcess failed: " + Marshal.GetLastWin32Error());
                return;
            }
            pid = pi.dwProcessId;
            Console.WriteLine("Successfully created Chrome process on WinSta0\\Default! PID: " + pid);
        });
        t.Start();
        t.Join();
        return pid;
    }
}
"@

$chromePath = "C:\Program Files\Google\Chrome\Application\chrome.exe"
$chromeArgs = "--remote-debugging-port=9222 --user-data-dir=C:\Users\welcome\chrome-live-keycloak --no-first-run --no-default-browser-check --start-maximized http://localhost:5173"

Write-Host "Killing any stale Chrome instances..."
Stop-Process -Name chrome -Force -ErrorAction SilentlyContinue
Start-Sleep -Seconds 1

Write-Host "Launching visible Chrome on WinSta0\Default for Keycloak Demo..."
$chromePid = [VisibleDesktopLauncherKeycloak]::LaunchOnUserDesktop($chromePath, $chromeArgs)
Write-Host "Chrome launched with PID: $chromePid"

Write-Host "Waiting for port 9222 to become available..."
$ready = $false
for ($i = 0; $i -lt 15; $i++) {
    Start-Sleep -Milliseconds 800
    $t = Test-NetConnection -ComputerName 127.0.0.1 -Port 9222 -WarningAction SilentlyContinue
    if ($t.TcpTestSucceeded) {
        $ready = $true
        Write-Host "Port 9222 is READY!"
        break
    }
}

if (-not $ready) {
    Write-Host "Error: Chrome port 9222 not reachable."
    exit 1
}

Write-Host "Starting Node.js Keycloak live demonstration runner..."
node scripts/demonstrate_keycloak.cjs

Write-Host "Keycloak demonstration complete! Keeping session alive..."
while ($true) {
    Start-Sleep -Seconds 3600
}
