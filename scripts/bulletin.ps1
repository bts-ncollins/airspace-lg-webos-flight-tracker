# Local, offline presenter lines for the television. No account data is spoken.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Speech
$folder=Join-Path $PSScriptRoot '../app/bulletin'
New-Item -ItemType Directory -Force -Path $folder | Out-Null
$lines=[ordered]@{
  intro='Good evening. Aristotle here, with the view from the control tower. Today we spotted'
  aircraft='different aircraft.'
  first='Primrose here. This was the first aircraft we spotted today. I had barely finished washing my whiskers.'
  closest='And the award for the closest flyby goes to the aircraft on your screen. I could almost wave a paw at it.'
  high='Now for our highest flyer. Even Aristotle cannot climb that far up the curtains.'
  busy='Here is our busiest hour for new arrivals. Each bar shows how many new aircraft we spotted.'
  empty='Good evening. Aristotle here. No flights in our notebook yet. Primrose, have you been sitting on it?'
  watch='Absolutely not. We only count the aircraft we see while the radar is watching the live sky.'
  night='That is all from the tower. From Aristotle and Primrose, good night and sweet dreams.'
  many='more than nine hundred and ninety-nine'
  hundred='hundred'
}
foreach($n in (0..19)+(2..9 | ForEach-Object {$_ * 10})){$lines["n$n"]="$n"}
$speaker=New-Object System.Speech.Synthesis.SpeechSynthesizer
$format=New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo(16000,[System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen,[System.Speech.AudioFormat.AudioChannel]::Mono)
try {
 foreach($key in $lines.Keys){
   $voice=if($key -in 'first','high','watch','night'){'Microsoft Zira Desktop'}else{'Microsoft David Desktop'}
   $speaker.SelectVoice($voice)
   $speaker.SetOutputToWaveFile((Join-Path $folder "$key.wav"),$format)
   $speaker.Speak($lines[$key])
   $speaker.SetOutputToNull()
 }
}finally{$speaker.Dispose()}
