# npm run email:setup : waits while you copy a Gmail App Password, saves it in .env and checks it with Gmail.
# It only looks for text of that shape (4 groups of 4 letters). The value is never shown.
param([string]$Email = '', [string]$EnvFile = (Join-Path $PSScriptRoot '..\.env'), [int]$Minutes = 10)
$ErrorActionPreference = 'Stop'
if (-not $Email) { $Email = (Read-Host 'OTP bhejne wala Gmail address likho').Trim().ToLower() }
if ($Email -notmatch '^[^@\s]+@[^@\s]+\.[^@\s]+$') { Write-Host 'Email sahi nahi hai. Dobara chalao.' -ForegroundColor Red; exit 1 }
$path = (Resolve-Path $EnvFile).Path
function Save-Value($name, $value) {
  $text = [IO.File]::ReadAllText($path); $re = '(?m)^' + $name + '=[^\r\n]*'
  if ($text -match $re) { $text = [regex]::Replace($text, $re, $name + '=' + $value) } else { $text = $text.TrimEnd() + "`n" + $name + '=' + $value + "`n" }
  [IO.File]::WriteAllText($path, $text, (New-Object Text.UTF8Encoding $false))
}
Write-Host ''
Write-Host "Gmail: $Email" -ForegroundColor Cyan
Write-Host 'Google ke page par 16 akshar ka App Password COPY karo. Yahan paste nahi karna hai. Intezaar kar raha hoon...' -ForegroundColor Cyan
$end = (Get-Date).AddMinutes($Minutes); $found = $false
while ((Get-Date) -lt $end -and -not $found) {
  $c = ''
  try { $c = [string](Get-Clipboard -Raw) } catch { }
  $c = ($c -replace [string][char]0xA0, ' ').Trim()
  if ($c -cmatch '^([a-z]{4} ?){3}[a-z]{4}$') { Save-Value 'SMTP_USER' $Email; Save-Value 'SMTP_PASS' ($c -replace ' ', ''); $found = $true; Write-Host '  OK: App Password save ho gaya' -ForegroundColor Green }
  else { Start-Sleep -Milliseconds 400 }
}
if (-not $found) { Write-Host 'App Password nahi mila. Dobara chalao.' -ForegroundColor Red; exit 1 }
node (Join-Path $PSScriptRoot 'email-check.mjs')
exit $LASTEXITCODE
