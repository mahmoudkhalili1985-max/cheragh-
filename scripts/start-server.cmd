@echo off
cd /d C:\CHERAGH\cheragh
set PORT=5173
set "BUNEXE=C:\Users\AC30\AppData\Local\Programs\@codebufffreebuff-desktop\resources\bun\bun.exe"
if exist "%BUNEXE%" (
  "%BUNEXE%" run server\index.ts
) else (
  bun run server\index.ts
)
