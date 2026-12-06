# Downloads the pinned CEF build, verifies its SHA1, and extracts it to third_party/cef (git-ignored).
# Bump $Version/$Sha1 from https://cef-builds.spotifycdn.com/index.json (stable, windows64, "standard").
param([string]$Dest = "$PSScriptRoot\..\third_party\cef")
$ErrorActionPreference = 'Stop'
$Version = '158.0.7+g8900448+chromium-158.0.8127.108'
$Sha1 = 'b6d85537648a55226a158301d9f9668d3fd027fc'
$Name = "cef_binary_${Version}_windows64"
$Url = 'https://cef-builds.spotifycdn.com/' + [uri]::EscapeDataString("$Name.tar.bz2")
New-Item -ItemType Directory -Force $Dest | Out-Null
$Archive = Join-Path $Dest "$Name.tar.bz2"
if (-not (Test-Path $Archive)) { Invoke-WebRequest $Url -OutFile $Archive }
if ((Get-FileHash $Archive -Algorithm SHA1).Hash.ToLower() -ne $Sha1) { Remove-Item $Archive; throw 'SHA1 mismatch' }
tar -xjf $Archive -C $Dest
Write-Host "CEF root: $((Resolve-Path (Join-Path $Dest $Name)).Path -replace '\','/')"
