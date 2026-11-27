param([ValidateSet('start','memory','stop')][string]$Action,[string]$ProfileDirectory,[string]$Url,[int]$RootPid)
$ErrorActionPreference = 'Stop'
if ($Action -eq 'start') {
  $env:MOZ_CRASHREPORTER_DISABLE = '1'
  $process = Start-Process -FilePath 'firefox.exe' -ArgumentList @('--headless','--no-remote','--profile',('"'+$ProfileDirectory+'"'),$Url) -WindowStyle Hidden -PassThru
  Write-Output $process.Id
  exit
}
$all = @(Get-CimInstance Win32_Process)
$owned = [System.Collections.Generic.HashSet[int]]::new()
if (-not $ProfileDirectory) { $ProfileDirectory = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../dist-test/firefox-preview/profile')) }
# Firefox's Windows launcher can exit before the actual browser. Identify only
# the isolated Firefox command line carrying this exact repository profile.
foreach ($process in $all) {
  if ($process.Name -eq 'firefox.exe' -and $process.CommandLine -and $process.CommandLine.IndexOf($ProfileDirectory,[StringComparison]::OrdinalIgnoreCase) -ge 0) { $null = $owned.Add([int]$process.ProcessId) }
}
do {
  $added = $false
  foreach ($process in $all) { if ($owned.Contains([int]$process.ParentProcessId) -and $owned.Add([int]$process.ProcessId)) { $added = $true } }
} while ($added)
if ($Action -eq 'memory') {
  $system = Get-CimInstance Win32_OperatingSystem
  $memory = @($all | Where-Object { $owned.Contains([int]$_.ProcessId) } | ForEach-Object { [pscustomobject]@{pid=$_.ProcessId;workingSetBytes=[long]$_.WorkingSetSize;privateBytes=[long]$_.PrivatePageCount;availableSystemBytes=([long]$system.FreePhysicalMemory*1024);totalSystemBytes=([long]$system.TotalVisibleMemorySize*1024)} })
  ConvertTo-Json -Compress -InputObject $memory
} else {
  # Only the isolated process launched above and its descendants are targeted.
  foreach ($process in $all) { if ($owned.Contains([int]$process.ProcessId)) { Stop-Process -Id $process.ProcessId -Force -ErrorAction SilentlyContinue } }
}
