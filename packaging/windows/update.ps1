# Run every minute by a task of the system. It does nothing until someone asks for an update in the
# web player; what is installed is always the latest release of the repository below.
$ErrorActionPreference = 'Stop'
$repo = 'emanique/krikasplayer-central-server'
$app = $PSScriptRoot
$request = Join-Path $env:ProgramData 'KriKas Player Central Server\config\stremio-server\update-request'
$status = "$app\update-status.txt"
if (-not (Test-Path -LiteralPath $request -PathType Leaf)) { exit 0 }

function Test-Idle {
  if (Get-CimInstance Win32_Process -Filter "Name like 'python%'" | Where-Object { $_.CommandLine -match 'central_subs\.py' }) { return $false }
  try { $d = Invoke-RestMethod 'http://127.0.0.1:11470/dashboard.json' -TimeoutSec 20 } catch { return $true }
  return -not ($d.playing.Count -or $d.transcoding.hlsSessions)
}

# Tells how much is done, in per cent: on a slow connection this takes minutes.
function Get-File($from, $to) {
  $size = 0
  $head = & curl.exe -sIL $from | Select-String '^content-length: (\d+)' | Select-Object -Last 1
  if ($head) { $size = [long]$head.Matches[0].Groups[1].Value }
  $curl = Start-Process curl.exe -PassThru -WindowStyle Hidden -ArgumentList "--fail --location --silent --retry 5 --connect-timeout 30 --speed-limit 1000 --speed-time 60 --output `"$to`" $from"
  # Without this, the exit code is not kept.
  [void]$curl.Handle
  while (-not $curl.WaitForExit(2000)) {
    if ($size -lt 1MB) { continue }
    # Opened, because Windows only tells the size of a file being written once it is closed.
    try { $file = [IO.File]::Open($to, 'Open', 'Read', 'ReadWrite') } catch { continue }
    Set-Content $status "downloading $([Math]::Floor($file.Length * 100 / $size))"
    $file.Close()
  }
  if ($curl.ExitCode) { throw "download failed: $from" }
}

# Up to 6 hours, until nobody used the server for 10 minutes, as a film may be paused. Someone who
# confirms the update meanwhile ends the wait: from then on it is no longer an automatic one.
function Wait-Quiet {
  $calm = 0
  for ($i = 0; $i -lt 4320; $i++) {
    if (Test-Path -LiteralPath $request -PathType Leaf) { [IO.File]::Delete($request); $script:auto = $false; return $true }
    if ($i % 6 -eq 0) {
      if (Test-Idle) { $calm++ } else { $calm = 0 }
      if ($calm -ge 20) { return $true }
    }
    Start-Sleep 5
  }
  return $false
}

try {
  # What someone confirmed starts at once. Only an automatic update, that nobody asked for, waits.
  $auto = (Get-Content -LiteralPath $request -Raw) -match '^auto'
  [IO.File]::Delete($request)
  $url = & curl.exe -sIL -o NUL -w '%{url_effective}' "https://github.com/$repo/releases/latest"
  if ($url -notmatch '/tag/v(\d+\.\d+\.\d+)$') { throw 'the latest version could not be read' }
  $latest = $Matches[1]
  $current = (Get-Content "$app\VERSION").Trim()
  if ([version]$latest -le [version]$current) { Remove-Item $status -ErrorAction SilentlyContinue; exit 0 }

  if ($auto) {
    Set-Content $status 'waiting'
    if (-not (Wait-Quiet)) { Set-Content $status 'failed: the server was still in use'; exit 0 }
  }

  Set-Content $status 'downloading'
  $name = "krikasplayer-central-server-$latest-windows-x86_64.exe"
  $from = "https://github.com/$repo/releases/download/v$latest"
  $dir = "$app\update"
  # What an update that stopped halfway left behind.
  Remove-Item -Recurse -Force $dir -ErrorAction SilentlyContinue
  New-Item -ItemType Directory -Force $dir | Out-Null
  foreach ($file in $name, "$name.sha256") {
    Get-File "$from/$file" "$dir\$file"
  }
  $wanted = ((Get-Content "$dir\$name.sha256") -split '\s+')[0]
  if ((Get-FileHash "$dir\$name" -Algorithm SHA256).Hash -ne $wanted) { throw 'the download is damaged' }
  Set-Content $status 'installing'
  # Someone may have started a film during the download.
  if ($auto -and -not (Test-Idle)) {
    Set-Content $status 'waiting'
    if (-not (Wait-Quiet)) { Set-Content $status 'failed: the server was still in use'; exit 0 }
    Set-Content $status 'installing'
  }
  # An automatic update that was switched off meanwhile is dropped.
  if ($auto -and -not (Invoke-RestMethod 'http://127.0.0.1:11470/settings' -TimeoutSec 20).values.autoUpdateEnabled) {
    Remove-Item -Recurse -Force $dir, $status -ErrorAction SilentlyContinue; exit 0
  }
  # Someone may have installed it by hand while this was waiting or downloading.
  if ([version]$latest -le [version](Get-Content "$app\VERSION").Trim()) {
    Remove-Item -Recurse -Force $dir, $status -ErrorAction SilentlyContinue; exit 0
  }
  # The same folder and choices as the first time (subtitles, drivers).
  $done = Start-Process "$dir\$name" -ArgumentList '/VERYSILENT', '/SUPPRESSMSGBOXES', '/NORESTART' -Wait -PassThru
  if ($done.ExitCode) { throw "the installer ended with $($done.ExitCode)" }
  Remove-Item -Recurse -Force $dir, $status -ErrorAction SilentlyContinue
} catch {
  Set-Content $status "failed: $_"
}
