<#
.SYNOPSIS
  Turns the PowerToys Awake keep-awake function on and off for work sessions.

.DESCRIPTION
  PowerToys runs Awake with --use-pt-config, so it watches its own settings file and applies changes live.
  This script edits only that file (mode and expiration), never starts or kills a process.
  Awake mode numbers: 0 = passive (off), 1 = indefinite, 2 = timed, 3 = expires at a date and time.
  We always use mode 3 with an expiry: if the "off" never runs (crash, closed window), Awake releases the PC by itself.

  Usage:
    powershell -NoProfile -File tools\awake.ps1 on 90       keep awake for 90 more minutes (renews the expiry)
    powershell -NoProfile -File tools\awake.ps1 grace 15    keep awake only 15 more minutes (end of a work turn)
    powershell -NoProfile -File tools\awake.ps1 off         release the PC now
    powershell -NoProfile -File tools\awake.ps1 status      show the current state

  Note: Awake blocks sleep from inactivity. Closing the laptop lid is a separate Windows setting
  (Power options, "When I close the lid": Do nothing) and is not changed here.
#>
param(
    [Parameter(Position = 0)][ValidateSet('on', 'grace', 'off', 'status')][string]$Action = 'status',
    [Parameter(Position = 1)][int]$Minutes = 60
)

$cfg = Join-Path $env:LOCALAPPDATA 'Microsoft\PowerToys\Awake\settings.json'
if (-not (Test-Path $cfg)) { Write-Output "Awake settings file not found: $cfg (is PowerToys Awake enabled?)"; exit 2 }

function Read-Cfg { Get-Content -Raw -Encoding UTF8 $cfg | ConvertFrom-Json }
function Write-Cfg($obj) {
    # Write to a temporary file and move it over the settings file, so a reader never sees a half-written file.
    $json = $obj | ConvertTo-Json -Depth 6 -Compress
    $tmp = "$cfg.$PID.tmp"
    [System.IO.File]::WriteAllText($tmp, $json, (New-Object System.Text.UTF8Encoding($false)))
    Move-Item -Path $tmp -Destination $cfg -Force
}

$c = Read-Cfg
switch ($Action) {
    'on' {
        # Hooks call this very often: skip the write while the current expiry is still at least half of the request away.
        $current = $null
        if ($c.properties.mode -eq 3) { try { $current = [datetime]::Parse($c.properties.expirationDateTime) } catch { } }
        if ($null -ne $current -and $current -gt (Get-Date).AddMinutes($Minutes / 2)) {
            Write-Output "Awake already ON until $($c.properties.expirationDateTime)"
            break
        }
        $c.properties.mode = 3
        $c.properties.keepDisplayOn = $false
        $c.properties.expirationDateTime = (Get-Date).AddMinutes($Minutes).ToString('o')
        Write-Cfg $c
        Write-Output "Awake ON until $($c.properties.expirationDateTime)"
    }
    'grace' {
        # Never shorten a longer running expiry: a background task may still be running.
        $target = (Get-Date).AddMinutes($Minutes)
        $current = $null
        if ($c.properties.mode -eq 3) { try { $current = [datetime]::Parse($c.properties.expirationDateTime) } catch { } }
        if ($null -eq $current -or $current -lt $target) {
            $c.properties.mode = 3
            $c.properties.keepDisplayOn = $false
            $c.properties.expirationDateTime = $target.ToString('o')
            Write-Cfg $c
        }
        Write-Output "Awake grace until $($c.properties.expirationDateTime)"
    }
    'off' {
        $c.properties.mode = 0
        Write-Cfg $c
        Write-Output 'Awake OFF'
    }
    'status' {
        $mode = @{ 0 = 'off (passive)'; 1 = 'indefinite'; 2 = 'timed'; 3 = 'until expiry' }[[int]$c.properties.mode]
        Write-Output "Awake mode: $mode; expiry: $($c.properties.expirationDateTime); display on: $($c.properties.keepDisplayOn)"
        $p = Get-Process -Name 'PowerToys.Awake' -ErrorAction SilentlyContinue
        Write-Output ("Awake process running: " + [bool]$p)
    }
}
