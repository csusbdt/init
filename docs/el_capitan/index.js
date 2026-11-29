await import("../init.js" + window.location.search);

clear_canvas();
draw(i_please_wait);

const [ 
  audio_buffer, 
  i_back, i_sfx,
  i_play_2, i_pause_2, i_vol_up, i_vol_dn,
  i_vol_0, i_vol_1, i_vol_2, i_vol_3, i_vol_4, i_vol_5, i_vol_6
] = await load([
  "./el_capitan.mp3"     ,
  "./images/back.png"    ,
  "./images/one.png"     ,
  "./images/play_2.png"  ,
  "./images/pause_2.png" ,
  "./images/vol_up.png"  ,
  "./images/vol_dn.png"  ,
  "./images/vol_0.png"   ,
  "./images/vol_1.png"   ,
  "./images/vol_2.png"   ,
  "./images/vol_3.png"   ,
  "./images/vol_4.png"   ,
  "./images/vol_5.png"   ,
  "./images/vol_6.png"
]);

const vols = [ i_vol_0, i_vol_1, i_vol_2, i_vol_3, i_vol_4, i_vol_5, i_vol_6 ];
let vol_i = null;
if (get("vol_i") === null) {
  vol_i = Math.floor(vols.length / 2);
  set("vol_i", vol_i);
}
vol_i = get("vol_i");

const update_canvas = () => {
  clear_canvas();
  draw(i_back);
  draw(i_sfx);
  draw(vols[vol_i]);
  if (music.playing()) {
    draw(i_pause_2);
  } else {
    draw(i_play_2);
  }
};

const music = create_music(audio_buffer, () => {
  update_canvas();
  disable_wake_lock();
});

const update_volume = _ => {
  music.set_gain(Math.pow(vol_i / vols.length, 2));
  set("vol_i", vol_i);
};

update_volume();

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
  if (pointer(e, i_sfx)) {
    play_bop();
    clear_canvas();
    draw(i_please_wait);
    stop();
    const { default: start_audio } = await import("../audio.js" + window.location.search);
    start_audio(start);
    return;
  }
  if (vol_i < vols.length - 1) {
    if (pointer(e, i_vol_up)) {
      play_bop();
      ++vol_i;
      update_volume();
      update_canvas();
      return;
    }
  }
  if (vol_i > 0) {
    if (pointer(e, i_vol_dn)) {
      play_bop();
      --vol_i;
      update_volume();
      update_canvas();
      return;
    }
  }
  if (music.playing()) {
    if (pointer(e, i_pause_2)) {
      play_bop();
      music.stop();
      disable_wake_lock();
      update_canvas();
      return;
    }
  } else {
    if (pointer(e, i_play_2)) {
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
