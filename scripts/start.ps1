<#
.SYNOPSIS
  Launch Versant Mastery AI.
.DESCRIPTION
  Starts the app. Use -Prod to build and run an optimized production server,
  otherwise runs the dev server with hot reload.
.EXAMPLE
  powershell -ExecutionPolicy Bypass -File scripts\start.ps1
  powershell -ExecutionPolicy Bypass -File scripts\start.ps1 -Prod
#>
param([switch]$Prod)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

if (-not (Test-Path "node_modules")) {
  Write-Host "Dependencies not installed. Run scripts\setup.ps1 first." -ForegroundColor Yellow
  exit 1
}
if (-not (Test-Path ".env")) {
  Write-Host ".env missing. Run scripts\setup.ps1 first." -ForegroundColor Yellow
  exit 1
}
if (-not (Test-Path "prisma\dev.db")) {
  Write-Host "Database missing - creating it now..." -ForegroundColor Yellow
  npm run db:push
  npm run db:seed
}

Write-Host "`n  Starting Versant Mastery AI at http://localhost:3000 ...`n" -ForegroundColor Cyan

if ($Prod) {
  npm run build
  npm run start
} else {
  npm run dev
}
