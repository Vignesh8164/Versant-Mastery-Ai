@echo off
REM One-click setup for Versant Mastery AI (Windows)
echo Starting Versant Mastery AI setup...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\setup.ps1"
echo.
pause
