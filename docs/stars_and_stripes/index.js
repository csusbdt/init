await import("../init.js" + window.location.search);

clear_canvas();
draw(i_please_wait);

const [ 
  audio_buffer, 
  i_back, i_play, i_pause
] = await load([
  "./stars_and_stripes_forever.mp3" ,
  "./images/back.png"               ,
  "./images/play.png"               ,
  "./images/pause.png"     
]);

const update_canvas = () => {
  clear_canvas();
  draw(i_back);
  if (music.playing()) draw(i_pause); else draw(i_play);
};

const music = create_music(audio_buffer, () => {
  update_canvas();
  disable_wake_lock();
});

const start = () => {
  update_canvas();
  document.addEventListener("pointerup", control, { signal: ac.signal });
};

const stop = () => {
  document.removeEventListener("pointerup", control);
};

const control = async e => {
  if (pointer(e, i_back)) {
    ac.abort();
    play_bop().then(() => goto("../"));
    return;
  }
  if (music.playing()) {
    if (pointer(e, i_pause)) {
      play_bop();
      music.stop();
      disable_wake_lock();
      update_canvas();
      return;
    }
  } else {
    if (pointer(e, i_play)) {
      play_bop();
      enable_wake_lock();
      music.start();
      update_canvas();
      return;
    }
  }
  play_thud();
};

start();
