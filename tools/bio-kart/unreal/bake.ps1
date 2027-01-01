# 언리얼을 화면 없이 띄워 하늘·바닥 재질을 만든다.  예: .\bake.ps1 -Jobs mats,sky   또는 -Jobs asphalt,sky_day
# -Stay : 끄지 않고 남아서 C:\Unreal\KartBake\cmd.txt 에 적힌 일(쉼표로 구분)을 이어서 함. quit 를 적으면 끝남
param([string[]]$Jobs = @('mats', 'extra', 'sky'), [switch]$Stay, [string]$Work = 'C:\Unreal\KartBake', [string]$Engine = "$env:USERPROFILE\Epic Games\UE_5.9")
$env:KART_WORK = $Work; $env:KART_JOBS = $Jobs -join ','; $env:KART_STAY = [int][bool]$Stay
$a = @("`"$Work\KartBake.uproject`"", "-ExecCmds=`"py $($PSScriptRoot -replace '\\','/')/bake.py`"", '-RenderOffscreen', '-unattended', '-nosplash', '-nosound', "-abslog=`"$Work\bake.log`"")
$p = Start-Process "$Engine\Engine\Binaries\Win64\UnrealEditor.exe" -ArgumentList $a -PassThru
$p.PriorityClass = 'BelowNormal'; "$($p.Id)" | Out-File "$Work\pid.txt" -Encoding ascii
$p.WaitForExit()
Select-String -Path "$Work\bake.log" -Pattern '\[KART\]|LogPython: Error' | ForEach-Object { $_.Line }
exit $p.ExitCode
