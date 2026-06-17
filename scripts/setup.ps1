<#
.SYNOPSIS
  One-time setup for Versant Mastery AI on Windows.
.DESCRIPTION
  Installs dependencies, configures the environment, creates and seeds the local
  SQLite database, and (optionally) helps set up Ollama for local AI.
.EXAMPLE
  powershell -ExecutionPolicy Bypass -File scripts\setup.ps1
#>

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

function Write-Step($msg) { Write-Host "`n=== $msg ===" -ForegroundColor Cyan }
function Write-Ok($msg)   { Write-Host "  [OK] $msg" -ForegroundColor Green }
function Write-Warn($msg) { Write-Host "  [!]  $msg" -ForegroundColor Yellow }

Write-Host "`n  Versant Mastery AI - Setup" -ForegroundColor Magenta
Write-Host "  ===========================`n"

# 1. Node check
Write-Step "Checking prerequisites"
try {
  $nodeVersion = (node --version)
  $major = [int]($nodeVersion.TrimStart('v').Split('.')[0])
  if ($major -lt 18) { throw "Node 18+ required (found $nodeVersion)." }
  Write-Ok "Node $nodeVersion"
} catch {
  Write-Host "  [X] Node.js 18+ is required. Install it from https://nodejs.org and re-run." -ForegroundColor Red
  exit 1
}

# 2. Environment file
Write-Step "Configuring environment"
if (-not (Test-Path ".env")) {
  Copy-Item ".env.example" ".env"
  # Generate a strong AUTH_SECRET
  $secret = -join ((1..64) | ForEach-Object { '{0:x}' -f (Get-Random -Max 16) })
  (Get-Content ".env") -replace 'AUTH_SECRET=.*', "AUTH_SECRET=`"$secret`"" | Set-Content ".env"
  Write-Ok ".env created with a generated AUTH_SECRET"
} else {
  Write-Ok ".env already exists (left unchanged)"
}

# 3. Dependencies
Write-Step "Installing dependencies (this may take a few minutes)"
npm install
Write-Ok "Dependencies installed"

# 4. Database
Write-Step "Setting up the database"
npm run db:generate
npm run db:push
npm run db:seed
Write-Ok "Database created and seeded"

# 5. Ollama (optional)
Write-Step "Checking for Ollama (optional, for local AI)"
$ollama = Get-Command ollama -ErrorAction SilentlyContinue
if ($ollama) {
  Write-Ok "Ollama is installed."
  $pull = Read-Host "  Pull the 'llama3' model now? (y/N)"
  if ($pull -eq "y") { ollama pull llama3 }
} else {
  Write-Warn "Ollama not found. The app works fully without it (procedural fallback)."
  Write-Warn "For AI features, install from https://ollama.com then run: ollama pull llama3"
}

Write-Host "`n  Setup complete!" -ForegroundColor Green
Write-Host "  Start the app with:  " -NoNewline; Write-Host "scripts\start.ps1" -ForegroundColor Cyan
Write-Host "  Then open:           " -NoNewline; Write-Host "http://localhost:3000`n" -ForegroundColor Cyan
Write-Host "  Demo login: demo@versant.local / demo1234"
Write-Host "  Admin login: admin@versant.local / admin123`n"
