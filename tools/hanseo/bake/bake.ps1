# 언리얼을 화면 없이 띄워 bake.py 를 돌림.  예: .\bake.ps1 -Times day,dusk,night -Quality production
param([string[]]$Times = @('day'), [string]$Quality = 'preview', [string]$Work = 'C:\Unreal\HanseoBake', [string]$Project = 'C:\Unreal\BioArcade\BioArcade.uproject', [string]$Engine = "$env:USERPROFILE\Epic Games\UE_5.9")
$env:HANSEO_WORK = $Work; $env:HANSEO_TIMES = $Times -join ','; $env:HANSEO_QUALITY = $Quality
$a = @("`"$Project`"", "-ExecutePythonScript=`"$PSScriptRoot\bake.py`"", '-EnablePlugins=PythonScriptPlugin,GLTFExporter,EditorScriptingUtilities', '-ini:Engine:[/Script/Engine.RendererSettings]:r.AllowStaticLighting=True', '-RenderOffscreen', '-unattended', '-nosplash', '-nosound', "-abslog=`"$Work\bake.log`"")
$p = Start-Process "$Engine\Engine\Binaries\Win64\UnrealEditor.exe" -ArgumentList $a -PassThru -Wait
Select-String -Path "$Work\bake.log" -Pattern '\[HANSEO\]|Lighting build|LogPython: Error' | ForEach-Object { $_.Line }
exit $p.ExitCode
