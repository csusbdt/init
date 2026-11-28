await import("../init.js" + window.location.search);

assert(audio.state === "running", "audio not running at start of index.js");

await artificial_delay(3);

const [ i_play_2, i_pause_2, audio_buffer ] = await load([
  "./images/play_2.png",
  "./images/pause_2.png",
  "./el_capitan.mp3"
]);

log("after asset loading");

const on_end = () => {
  clear_canvas();
  draw(i_play_2);
};

const music = create_music(audio_buffer, on_end);

log("after create_music");

const update_canvas = () => {
  clear_canvas();
  if (music.playing()) {
    draw(i_pause_2);
  } else {
    draw(i_play_2);
  }
};

update_canvas();

window.on_touch_me = update_canvas;

window.addEventListener("pageshow", () => {
  log("pageshow " + audio.state);
  if (audio.state !== "running") {
      clear_canvas();
      draw(i_touch_me);
  }
});

document.addEventListener("pointerup", e => {
  if (touch_me) {
    touch_me = false;
    return;
  }
  if (music.playing()) {
    if (pointer(e, i_pause_2)) {
      music.stop();
      update_canvas();
      return;
    }
  } else {
    if (pointer(e, i_play_2)) {
      music.start();
      update_canvas();
      return;
    }
  }
  play_thud();
});
