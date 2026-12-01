# init

Description

> musical canvas app

Definition of _canvas app_

> A touch-oriented web app that runs inside a canvas element

Characteristics

- 2D art
- All images are 1920 x 1080, mostly with transparent backgrounds
- Images used for pixel-perfect touch and mouse click detection
- UI sound effects
- Supports music and synchronization with music
- minimal core library easy to understand (init.js)

notes:

~~~
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope Process
python -m http.server 8080 -d docs
git reset --hard HEAD~1
ffmpeg -i stars_and_stripes_forever_org.mp3 -ar 22050 stars_and_stripes_forever.mp3
ffmpeg -i washington_post_1924_org.mp3 -ar 22050 washington_post_1924.mp3
~~~

For console output on iPhone, go to chrome://inspect

