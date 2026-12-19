' Starts the CHERAGH local server in the background (no console window).
' Copies of this file live in the Windows Startup folder, so the site is
' ready on http://127.0.0.1:5173/ every time you log in.
Set shell = CreateObject("WScript.Shell")
shell.Run """C:\CHERAGH\cheragh\scripts\start-server.cmd""", 0, False
