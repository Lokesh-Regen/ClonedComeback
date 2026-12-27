# Deploy ClonedComeback to Cloudflare Workers (permanent, not preview).
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
Set-Location $root

$envFile = Join-Path $root '.env.local'
if (-not (Test-Path $envFile)) { throw 'Missing .env.local' }

$vars = @{}
Get-Content $envFile | ForEach-Object {
  if ($_ -match '^\s*#' -or $_ -notmatch '=') { return }
  $i = $_.IndexOf('=')
  $vars[$_.Substring(0, $i).Trim()] = $_.Substring($i + 1).Trim()
}

$required = @(
  'SUPABASE_URL', 'SUPABASE_PUBLISHABLE_KEY', 'SUPABASE_SERVICE_ROLE_KEY', 'SUPABASE_PROJECT_ID',
  'VITE_SUPABASE_URL', 'VITE_SUPABASE_PUBLISHABLE_KEY', 'VITE_SUPABASE_PROJECT_ID'
)
foreach ($k in $required) {
  if (-not $vars[$k]) { throw "Missing $k in .env.local" }
}

if (-not (Test-Path '.output/server/index.mjs')) {
  Write-Host 'Running npm run build...'
  npm run build
}

$wranglerArgs = @(
  'deploy', '.output/server',
  '--name', 'cloned-comeback',
  '--compatibility-date', '2026-12-14',
  '--compatibility-flags', 'nodejs_compat',
  '--assets', '.output/public',
  '--var', "SUPABASE_URL:$($vars['SUPABASE_URL'])",
  '--var', "SUPABASE_PUBLISHABLE_KEY:$($vars['SUPABASE_PUBLISHABLE_KEY'])",
  '--var', "SUPABASE_SERVICE_ROLE_KEY:$($vars['SUPABASE_SERVICE_ROLE_KEY'])",
  '--var', "SUPABASE_PROJECT_ID:$($vars['SUPABASE_PROJECT_ID'])",
  '--var', "VITE_SUPABASE_URL:$($vars['VITE_SUPABASE_URL'])",
  '--var', "VITE_SUPABASE_PUBLISHABLE_KEY:$($vars['VITE_SUPABASE_PUBLISHABLE_KEY'])",
  '--var', "VITE_SUPABASE_PROJECT_ID:$($vars['VITE_SUPABASE_PROJECT_ID'])"
)

& npx wrangler @wranglerArgs