# Generate fictional speech locally for the opt-in Saaras test.
$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Speech
$directory = Join-Path $PSScriptRoot "../private"
New-Item -ItemType Directory -Force -Path $directory | Out-Null
$voice = New-Object System.Speech.Synthesis.SpeechSynthesizer
try {
  $voice.SetOutputToWaveFile((Join-Path $directory "courtyard.wav"))
  $voice.Speak("There was a large courtyard with a tree and a radio.")
} finally {
  $voice.Dispose()
}
