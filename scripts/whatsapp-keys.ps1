# npm run whatsapp:keys : waits while you copy the Vendor UID and the API token from BizChatAPI, and saves them in .env.
# It only looks for text of those two shapes, and saves each one as soon as it is copied. Values are never shown or sent.
param([string]$EnvFile = (Join-Path $PSScriptRoot '..\.env'), [int]$Minutes = 5)
$ErrorActionPreference = 'Stop'
$path = (Resolve-Path $EnvFile).Path
function Save-Value($name, $value) {
  $text = [IO.File]::ReadAllText($path); $re = '(?m)^' + $name + '=[^\r\n]*'
  if ($text -match $re) { $text = [regex]::Replace($text, $re, $name + '=' + $value) } else { $text = $text.TrimEnd() + "`n" + $name + '=' + $value + "`n" }
  [IO.File]::WriteAllText($path, $text, (New-Object Text.UTF8Encoding $false))
}
$now = [IO.File]::ReadAllText($path)
$uid = $now -match '(?m)^BIZCHAT_VENDOR_UID=\S+'; $tok = $now -match '(?m)^BIZCHAT_API_TOKEN=\S+'
$last = ''; $end = (Get-Date).AddMinutes($Minutes)
Write-Host ''
if ($uid) { Write-Host '  OK: Vendor UID pehle se save hai' -ForegroundColor Green }
if ($tok) { Write-Host '  OK: API token pehle se save hai' -ForegroundColor Green }
if (-not ($uid -and $tok)) { Write-Host 'BizChatAPI page par baaki value copy karo. Yahan paste nahi karna hai. Intezaar kar raha hoon...' -ForegroundColor Cyan }
while ((Get-Date) -lt $end -and -not ($uid -and $tok)) {
  $c = ''
  try { $c = [string](Get-Clipboard -Raw) } catch { }
  if ($c -and $c -ne $last) {
    $last = $c; $hit = $false
    $u = [regex]::Match($c, '(?<![0-9A-Za-z-])[0-9a-fA-F]{8}(-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}(?![0-9A-Za-z-])')
    $t = [regex]::Match($c, '(?<![0-9A-Za-z|_-])[0-9A-Za-z|_-]{64}(?![0-9A-Za-z|_-])')
    if ($u.Success) { $hit = $true; if (-not $uid) { Save-Value 'BIZCHAT_VENDOR_UID' $u.Value; $uid = $true; Write-Host '  OK: Vendor UID save ho gaya' -ForegroundColor Green } }
    if ($t.Success) { $hit = $true; if (-not $tok) { Save-Value 'BIZCHAT_API_TOKEN' $t.Value; $tok = $true; Write-Host '  OK: API token save ho gaya' -ForegroundColor Green } }
    if (-not $hit) { Write-Host ('  Yeh token ya UID nahi laga (' + $c.Trim().Length + ' characters). Token poore 64 characters ka hota hai.') -ForegroundColor Yellow }
  }
  Start-Sleep -Milliseconds 400
}
if (-not ($uid -and $tok)) { Write-Host 'Dono values nahi mili. Dobara chalao.' -ForegroundColor Red; exit 1 }
Write-Host 'Ho gaya: dono values .env mein save hain.' -ForegroundColor Green
