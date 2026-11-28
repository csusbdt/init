await import("../init.js" + window.location.search);

assert(audio.state === "running", "audio not running at start of index.js");

clear_canvas();
draw(i_please_wait);

const [ i_play_2, i_pause_2, audio_buffer ] = await load([
  "./images/play_2.png",
  "./images/pause_2.png",
  "./el_capitan.mp3"
]);

const on_end = () => {
  clear_canvas();
  draw(i_play_2);
  disable_wake_lock();
};

const music = create_music(audio_buffer, on_end);

const update_canvas = () => {
  clear_canvas();
  if (music.playing()) {
    draw(i_pause_2);
  } else {
    draw(i_play_2);
  }
};

update_canvas();

document.addEventListener("pointerup", e => {
  if (music.playing()) {
    if (pointer(e, i_pause_2)) {
      music.stop();
      disable_wake_lock();
      update_canvas();
      return;
    }
  } else {
    if (pointer(e, i_play_2)) {
      enable_wake_lock();
      music.start();
      update_canvas();
      return;
    }
  }
  play_thud();
});
