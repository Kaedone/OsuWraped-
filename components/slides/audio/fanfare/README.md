# Фанфары слайда ранга

`public/audio/fanfare.mp3` (6 с, моно, 96 кбит/с) синтезирован скриптом `gen.py` с нуля: без
чужих сэмплов и записей, поэтому права наши. Пересобрать:

```sh
python3 gen.py && ffmpeg -y -i fanfare.wav -ac 1 -codec:a libmp3lame -b:a 96k ../../../../public/audio/fanfare.mp3
```

Нужен только numpy.
