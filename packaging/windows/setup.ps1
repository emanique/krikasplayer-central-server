# Run by the installer, as administrator: everything that is not copying files.
param([switch]$Subtitles, [switch]$Drivers, [switch]$Stop, [switch]$Remove,
  [switch]$Restart, [switch]$Pause, [switch]$Resume)
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$app = $PSScriptRoot
$task = 'KriKas Player Central Server'
$data = Join-Path $env:ProgramData 'KriKas Player Central Server'
$url = 'http://127.0.0.1:11470'
$authority = "$data\config\stremio-server\https-ca-cert.pem"
$repo = 'emanique/krikasplayer-central-server'
$tray = "$app\krikasplayer-tray.exe"

function Stop-Server([switch]$KeepIcon) {
  # Disabled first, or the repeating trigger starts it again while files are being replaced.
  Disable-ScheduledTask $task -ErrorAction SilentlyContinue | Out-Null
  Stop-ScheduledTask $task -ErrorAction SilentlyContinue
  # Only what was started from this folder: a Stremio on this computer is left alone. During an update
  # the installer itself runs from the folder "update".
  Get-Process | Where-Object { $_.Path -and $_.Path.StartsWith("$app\") -and -not $_.Path.StartsWith("$app\update\") -and -not ($KeepIcon -and $_.Path -eq $tray) } | Stop-Process -Force -ErrorAction SilentlyContinue
  Start-Sleep 1
}

# The browsers of this computer trust the certificates this server makes. Its authority is only good
# for krikasplayer.rock and private addresses, and its key never leaves this computer.
function Add-Trust {
  $ca = New-Object Security.Cryptography.X509Certificates.X509Certificate2 $authority
  Remove-Trust $ca.Thumbprint
  Import-Certificate -FilePath $authority -CertStoreLocation Cert:\LocalMachine\Root | Out-Null
  Set-Content "$app\https-trusted.txt" $ca.Thumbprint
  "HTTPS authority trusted on this computer. SHA-256: $(Get-Fingerprint $ca)"
}
# Only what this installer added, and never $except.
function Remove-Trust($except) {
  if (-not (Test-Path "$app\https-trusted.txt")) { return }
  $old = (Get-Content "$app\https-trusted.txt" -Raw).Trim()
  if ($old -match '^[0-9A-F]{40}$' -and $old -ne $except) { Remove-Item "Cert:\LocalMachine\Root\$old" -ErrorAction SilentlyContinue }
  if (-not $except) { Remove-Item "$app\https-trusted.txt" }
}
function Get-Fingerprint($certificate) {
  $sha = [Security.Cryptography.SHA256]::Create()
  [BitConverter]::ToString($sha.ComputeHash($certificate.RawData)) -replace '-', ':'
}

function Wait-Server {
  for ($n = 0; ; $n++) {
    try { [void](Invoke-WebRequest -UseBasicParsing "$url/settings" -TimeoutSec 5); break } catch { if ($n -ge 60) { throw 'the server did not start' }; Start-Sleep 1 }
  }
}

if ($Stop) { Stop-Server; exit 0 }
# Asked for in the icon next to the clock. A paused server stays stopped, also after Windows restarts.
if ($Restart -or $Pause -or $Resume) {
  try {
    if (-not $Resume) { Stop-Server -KeepIcon }
    if (-not $Pause) {
      Enable-ScheduledTask $task | Out-Null
      Start-ScheduledTask $task
      Wait-Server
    }
    exit 0
  } catch { exit 1 }
}
if ($Remove) {
  Stop-Server
  Remove-Trust
  Unregister-ScheduledTask $task -Confirm:$false -ErrorAction SilentlyContinue
  Unregister-ScheduledTask "$task icon" -Confirm:$false -ErrorAction SilentlyContinue
  Unregister-ScheduledTask "$task update" -Confirm:$false -ErrorAction SilentlyContinue
  Get-NetFirewallRule -Group $task -ErrorAction SilentlyContinue | Remove-NetFirewallRule
  exit 0
}

function Get-Model($from, $to, $sha) {
  if ((Test-Path $to) -and (Get-Item $to).Length -gt 0) { return }
  "Downloading $(Split-Path $to -Leaf)"
  New-Item -ItemType Directory -Force (Split-Path $to) | Out-Null
  & curl.exe --fail --location --silent --show-error --retry 5 --connect-timeout 30 --speed-limit 1000 --speed-time 60 --output "$to.part" $from
  if ($LASTEXITCODE) { throw "download failed: $from" }
  if ($sha -and (Get-FileHash "$to.part" -Algorithm SHA256).Hash -ne $sha) { Remove-Item "$to.part"; throw "damaged download: $from" }
  Move-Item -Force "$to.part" $to
}

function Install-Models {
  $hf = 'https://huggingface.co'
  $m = "$app\subtitles\whisper\models"
  Get-Model "$hf/ggerganov/whisper.cpp/resolve/main/ggml-small.bin" "$m\ggml-small.bin" '1be3a9b2063867b937e64e2ec7483364a79917e157fa98c5d94b5c1fffea987b'
  Get-Model "$hf/ggerganov/whisper.cpp/resolve/main/ggml-base.en.bin" "$m\ggml-base.en.bin" 'a03779c86df3323075f5e796cb2ce5029f00ec8869eee3fdfb897afe36c6d002'
  Get-Model "$hf/ggml-org/whisper-vad/resolve/main/ggml-silero-v6.2.0.bin" "$m\ggml-silero-v6.2.0.bin" '2aa269b785eeb53a82983a20501ddf7c1d9c48e33ab63a41391ac6c9f7fb6987'
  $opus = "$app\subtitles\models\opus-en-pt"
  if (-not (Test-Path "$opus\model.bin")) {
    Get-Model "https://github.com/$repo/releases/download/models-1/opus-en-pt-int8.tar.gz" "$opus\opus.tar.gz"
    & tar.exe -xzf "$opus\opus.tar.gz" -C $opus
    if ($LASTEXITCODE) { throw 'the translation model could not be unpacked' }
    Remove-Item "$opus\opus.tar.gz"
  }
}

# Windows normally installs these by itself. This is for a card still on the basic display driver.
function Install-Drivers {
  $basic = Get-CimInstance Win32_VideoController | Where-Object { $_.Name -match 'Basic Display|Básico' -or $_.ConfigManagerErrorCode -eq 28 }
  if (-not $basic) { 'Graphics driver already installed'; return }
  $session = New-Object -ComObject Microsoft.Update.Session
  $found = $session.CreateUpdateSearcher().Search("IsInstalled=0 and Type='Driver'").Updates
  $wanted = New-Object -ComObject Microsoft.Update.UpdateColl
  foreach ($u in $found) { if ($u.DriverClass -eq 'Display') { if (-not $u.EulaAccepted) { $u.AcceptEula() }; [void]$wanted.Add($u); $u.Title } }
  if ($wanted.Count -eq 0) { 'Windows Update has no driver for this card'; return }
  $d = $session.CreateUpdateDownloader(); $d.Updates = $wanted; [void]$d.Download()
  $i = $session.CreateUpdateInstaller(); $i.Updates = $wanted; "Result: $($i.Install().ResultCode)"
}

# The same server under the name it had up to 1.0.9: its films, settings and models are taken over,
# and its own uninstaller removes the rest.
function Move-OldInstallation {
  $old = 'Stremio Central Server'
  $oldData = Join-Path $env:ProgramData $old
  $key = 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\{6F0B3E0C-52D1-4C0B-9C64-2C1C2B7E5A11}_is1'
  $entry = Get-ItemProperty $key -ErrorAction SilentlyContinue
  if (-not $entry) { return }
  "Taking over the older version"
  $oldApp = $entry.InstallLocation.TrimEnd('\')
  if (Test-Path "$oldApp\setup.ps1") {
    $stop = Start-Process powershell.exe -ArgumentList "-NoProfile -ExecutionPolicy Bypass -File `"$oldApp\setup.ps1`" -Stop" -Wait -PassThru -WindowStyle Hidden
    if ($stop.ExitCode) { throw 'the old server could not be stopped' }
  }
  Move-OldData $oldData $oldApp
  $uninstaller = $entry.UninstallString.Trim('"')
  if (Test-Path $uninstaller) {
    # Asks nothing, and keeps the data, that is no longer there.
    Start-Process $uninstaller -ArgumentList '/VERYSILENT', '/SUPPRESSMSGBOXES', '/NORESTART' -Wait
  }
}

function Move-OldData($oldData, $oldApp) {
  if ((Test-Path "$oldData\config") -and -not (Test-Path "$data\config")) {
    Get-ChildItem -Force $oldData | Where-Object { $_.Name -ne 'setup.log' } | Move-Item -Destination $data
    $settings = "$data\config\stremio-server\settings.json"
    if (Test-Path $settings) {
      # In JSON each \ is written twice. No byte order mark: the server does not read one.
      $text = [IO.File]::ReadAllText($settings).Replace($oldData.Replace('\', '\\'), $data.Replace('\', '\\'))
      [IO.File]::WriteAllText($settings, $text)
    }
  }
  foreach ($part in 'subtitles\whisper\models', 'subtitles\models') {
    if ((Test-Path "$oldApp\$part") -and -not (Test-Path "$app\$part")) {
      New-Item -ItemType Directory -Force (Split-Path "$app\$part") | Out-Null
      Move-Item "$oldApp\$part" "$app\$part"
    }
  }
}

# Lets the server start the task of the updates, and nothing else about it: a confirmed update then
# starts at once, and not at the next minute.
function Grant-Update {
  $service = New-Object -ComObject Schedule.Service
  $service.Connect()
  $found = $service.GetFolder('\').GetTask("$task update")
  $rights = $found.GetSecurityDescriptor(0xF)
  if ($rights -notmatch ';;;LS\)') { $found.SetSecurityDescriptor("$rights(A;;GRGX;;;LS)", 0) }
}

function Install-Server {
  # The account "LocalService" has few rights: it may only write in the data folder.
  & icacls.exe $data /grant '*S-1-5-19:(OI)(CI)M' /Q | Out-Null
  # As in Linux, the settings and the accounts are for the server and the administrators only.
  $config = "$data\config"
  New-Item -ItemType Directory -Force $config | Out-Null
  & icacls.exe $config /inheritance:r /grant:r '*S-1-5-19:(OI)(CI)M' '*S-1-5-18:(OI)(CI)F' '*S-1-5-32-544:(OI)(CI)F' /Q | Out-Null
  if ($LASTEXITCODE) { 'The rights of the settings folder were not changed' }
  elseif (Get-ChildItem -Force $config) { & icacls.exe "$config\*" /reset /T /C /Q | Out-Null }
  $settings = "$data\config\stremio-server\settings.json"
  $first = -not (Test-Path $settings)
  $busy = Get-NetTCPConnection -State Listen -LocalPort 11470, 12470 -ErrorAction SilentlyContinue | Select-Object -First 1
  if ($busy) { throw "port $($busy.LocalPort) is already used by $((Get-Process -Id $busy.OwningProcess).Name)" }
  $action = New-ScheduledTaskAction -Execute "$app\server.exe" -Argument "--no-tray --auto-https --data-dir `"$data`"" -WorkingDirectory $app
  $always = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -ExecutionTimeLimit ([TimeSpan]::Zero) -RestartCount 99 -RestartInterval (New-TimeSpan -Minutes 1) -MultipleInstances IgnoreNew -Priority 5
  # Task Scheduler does not restart a program that crashed. A trigger every minute does,
  # and is ignored while the server is running (MultipleInstances IgnoreNew).
  $every = New-ScheduledTaskTrigger -Once -At (Get-Date) -RepetitionInterval (New-TimeSpan -Minutes 1)
  Register-ScheduledTask $task -Force -Action $action -Trigger (New-ScheduledTaskTrigger -AtStartup), $every -Settings $always `
    -Principal (New-ScheduledTaskPrincipal -UserId 'S-1-5-19' -LogonType ServiceAccount) | Out-Null
  Get-NetFirewallRule -Group $task -ErrorAction SilentlyContinue | Remove-NetFirewallRule
  foreach ($protocol in 'TCP', 'UDP') {
    New-NetFirewallRule -DisplayName "KriKas Player ($protocol)" -Group $task -Direction Inbound -Action Allow -Protocol $protocol -Program "$app\server.exe" -Profile Private, Domain | Out-Null
    # Windows calls most new Wi-Fi networks public: there, only the devices of the same network get in.
    New-NetFirewallRule -DisplayName "KriKas Player ($protocol, public network)" -Group $task -Direction Inbound -Action Allow -Protocol $protocol -Program "$app\server.exe" -Profile Public -RemoteAddress LocalSubnet | Out-Null
  }
  # Does the updates asked for in the web player. Left as it is when it exists: during an update it
  # is the one running this installer.
  if (-not (Get-ScheduledTask "$task update" -ErrorAction SilentlyContinue)) {
    $update = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument "-NoProfile -ExecutionPolicy Bypass -File `"$app\update.ps1`""
    $minute = New-ScheduledTaskTrigger -Once -At (Get-Date) -RepetitionInterval (New-TimeSpan -Minutes 1)
    Register-ScheduledTask "$task update" -Action $update -Trigger $minute -User 'SYSTEM' -RunLevel Highest `
      -Settings (New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -ExecutionTimeLimit (New-TimeSpan -Hours 8) -MultipleInstances IgnoreNew) | Out-Null
  }
  try { Grant-Update } catch { "Update task: $_" }
  Start-ScheduledTask $task
  Wait-Server
  if ($first) {
    # 50 GB of cache, never more than half of the free disk, in whole GB (the server's own rule).
    $free = (Get-PSDrive ([IO.Path]::GetPathRoot($data).Substring(0, 1))).Free
    $size = [long][Math]::Max(1, [Math]::Min(50, [Math]::Floor($free / 2GB))) * 1GB
    $body = @{ cacheSize = $size; proxyStreamsEnabled = $true; btMaxConnections = 400 } | ConvertTo-Json
    [void](Invoke-WebRequest -UseBasicParsing -Method Post "$url/settings" -ContentType 'application/json' -Body $body)
  }
}

# The icon next to the clock, for whoever signs in. A task, and not the usual registry key, because it
# also brings the icon back after an update, which runs without anyone's desktop.
function Install-Icon {
  Register-ScheduledTask "$task icon" -Force -Action (New-ScheduledTaskAction -Execute $tray) -Trigger (New-ScheduledTaskTrigger -AtLogOn) `
    -Principal (New-ScheduledTaskPrincipal -GroupId 'S-1-5-32-545' -RunLevel Limited) `
    -Settings (New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -ExecutionTimeLimit ([TimeSpan]::Zero) -MultipleInstances Parallel) | Out-Null
  Start-ScheduledTask "$task icon"
}

New-Item -ItemType Directory -Force $data | Out-Null
$log = "$data\setup.log"
$failed = $false
& {
  Get-Date
  try {
    Stop-Server
    Move-OldInstallation
    if ($Drivers) { try { Install-Drivers } catch { "Drivers: $_" } }
    # Without the models everything else works, so a failed download is not a failed installation.
    if ($Subtitles) { try { Install-Models } catch { "Subtitles: $_" } }
    Install-Server
    $address = "$data\config\stremio-server\https-address.txt"
    for ($n = 0; $n -lt 20 -and -not (Test-Path $address); $n++) { Start-Sleep 1 }
    if (Test-Path $address) { "HTTPS: $(Get-Content $address)" } else { 'HTTPS did not start; http works' }
    if (Test-Path $authority) { try { Add-Trust } catch { "The HTTPS authority was not added to this computer: $_" } }
    try { Install-Icon } catch { "Icon: $_" }
    'Ready'
  } catch { "FAILED: $_"; $script:failed = $true }
} *>&1 | Out-File -Encoding utf8 $log
if ($failed) { exit 1 }
exit 0
