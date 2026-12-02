# Фанфары слайда ранга

`public/audio/fanfare.mp3` (6 с, моно, 96 кбит/с) синтезирован скриптом `gen.py` с нуля: без
чужих сэмплов и записей, поэтому права наши. Пересобрать:

```sh
python3 gen.py && ffmpeg -y -i fanfare.wav \
  -af "acompressor=threshold=-36dB:ratio=6:attack=8:release=250:makeup=4,loudnorm=I=-14:TP=-1.5:LRA=7" \
  -ar 44100 -ac 1 -codec:a libmp3lame -b:a 96k ../../../../public/audio/fanfare.mp3
```

Нужны numpy и ffmpeg. Компрессор и `loudnorm` выводят громкость к −14 LUFS, как у превью карт:
без них фанфары выходили на −31 LUFS и на телефоне после превью их почти не было слышно.
