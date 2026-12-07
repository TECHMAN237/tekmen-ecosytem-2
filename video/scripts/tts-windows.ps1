# Windows text-to-speech (built-in OneCore voices, no key, no network), called by scripts/voiceover.mjs --engine=windows.
# Input: a UTF-8 JSON file, an array of { text, voice, lang, rate, out }. Writes one WAV (16-bit PCM) per item.
param([Parameter(Mandatory = $true)][string]$Jobs)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Runtime.WindowsRuntime
[void][Windows.Media.SpeechSynthesis.SpeechSynthesizer, Windows.Media.SpeechSynthesis, ContentType = WindowsRuntime]
[void][Windows.Storage.Streams.DataReader, Windows.Storage.Streams, ContentType = WindowsRuntime]
$asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
function Wait-WinRt($op, [type]$type) { $t = $asTask.MakeGenericMethod($type).Invoke($null, @($op)); [void]$t.Wait(-1); $t.Result }

$items = [IO.File]::ReadAllText($Jobs, [Text.Encoding]::UTF8) | ConvertFrom-Json
$synth = New-Object Windows.Media.SpeechSynthesis.SpeechSynthesizer
$voices = [Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices
foreach ($it in $items) {
  $v = $voices | Where-Object { $_.DisplayName -eq $it.voice } | Select-Object -First 1
  if (-not $v) { throw "Voice not installed: $($it.voice)" }
  $synth.Voice = $v
  $text = [Security.SecurityElement]::Escape($it.text)
  $ssml = "<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='$($it.lang)'><prosody rate='$($it.rate)'>$text</prosody></speak>"
  $stream = Wait-WinRt ($synth.SynthesizeSsmlToStreamAsync($ssml)) ([Windows.Media.SpeechSynthesis.SpeechSynthesisStream])
  $reader = New-Object Windows.Storage.Streams.DataReader($stream.GetInputStreamAt(0))
  $size = [uint32]$stream.Size
  [void](Wait-WinRt ($reader.LoadAsync($size)) ([uint32]))
  $bytes = New-Object byte[] $size
  $reader.ReadBytes($bytes)
  [IO.File]::WriteAllBytes($it.out, $bytes)
  $reader.Dispose(); $stream.Dispose()
  Write-Output ("{0}  {1}" -f $it.voice, [IO.Path]::GetFileName($it.out))
}
