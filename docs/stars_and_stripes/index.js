await import("../init.js" + window.location.search);

clear_canvas();
draw(i_please_wait);

const [ 
  audio_buffer, 
  i_back         , i_menu          , 
  i_play         , i_pause         , 
  i_about        , i_about_0       , i_about_link ,
  i_looping_on   , i_looping_off   ,
  i_gain_dn_0    , i_gain_up_0     ,
  i_gain_dn_1    , i_gain_up_1     ,
  i_gain_dn_2    , i_gain_up_2     ,
  i_gain_dn_3    , i_gain_up_3
] = await load([
  "./stars_and_stripes_forever.mp3" ,
  "./images/back.png"               ,
  "./images/menu.png"               ,
  "./images/play.png"               ,
  "./images/pause.png"              ,
  "./images/about.png"              ,
  "./images/about_0.png"            ,
  "./images/about_link.png"         ,
  "./images/looping_on.png"         ,
  "./images/looping_off.png"        ,
  "./images/gain_dn_0.png"          ,
  "./images/gain_up_0.png"          ,
  "./images/gain_dn_1.png"          ,
  "./images/gain_up_1.png"          ,
  "./images/gain_dn_2.png"          ,
  "./images/gain_up_2.png"          ,
  "./images/gain_dn_3.png"          ,
  "./images/gain_up_3.png"
]);

const music_gain_dn = [ i_gain_dn_0, i_gain_dn_1, i_gain_dn_2, i_gain_dn_3 ];
const music_gain_up = [ i_gain_up_0, i_gain_up_1, i_gain_up_2, i_gain_up_3 ];

const update_canvas = () => {
  clear_canvas();
  draw(i_back);
  draw(i_menu);
  get("music_looping") ? draw(i_looping_on) : draw(i_looping_off);
  draw(music_gain_dn[ get("music_gain_i") ]);
  draw(music_gain_up[ get("music_gain_i") ]);
  if (music.playing()) draw(i_pause); else draw(i_play);
  is_about ? draw(i_about_0) : draw(i_about);
};

const music = create_music(audio_buffer, () => {
  update_canvas();
  disable_wake_lock();
});

const set_music_gain = i => {
  set("music_gain_i", i);
  music.set_gain(Math.pow(i / music_gain_dn.length, 2));
};

set_music_gain(get("music_gain_i", 1));

const start = () => {
  update_canvas();
  document.addEventListener("pointerup", control, { signal: ac.signal });
};

const stop = () => {
  document.removeEventListener("pointerup", control);
};

let is_about = false;

const control = async e => {
  if (is_about) {
    if (pointer(e, i_about_link)) {
      window.open(
        "https://www.marineband.marines.mil/Audio-Resources/The-Complete-Marches-of-John-Philip-Sousa/The-Stars-and-Stripes-Forever-March/", 
        '_blank', 'noopener,noreferrer'
      );
    }
    if (pointer(e, i_about_0)) {
      is_about = false;
      play_bop();
      update_canvas();
      return;
    }
  } else {
    if (pointer(e, i_about)) {
      is_about = true;
      play_bop();
      update_canvas();
      return;
    }
  }
  if (pointer(e, i_back)) {
    play_bop().then(() => goto(".."));
    return;
  }
  if (pointer(e, i_menu)) {
    play_bop();
    clear_canvas();
    draw(i_please_wait);
    stop();
    const { default: start_audio } = await import("../audio.js" + window.location.search);
    start_audio(start);
    return;
  }
  if (pointer(e, i_about)) {
    play_bop();
    clear_canvas();
    draw(i_please_wait);
    stop();
    const { default: start_audio } = await import("../audio.js" + window.location.search);
    start_audio(start);
    return;
  }
  let i = get("music_gain_i");
  if (i > 0 && pointer(e, music_gain_dn[i])) {
    set_music_gain(--i);
    play_bop();
    update_canvas();
    return;
  }
  if (i < music_gain_up.length - 1 && pointer(e, music_gain_up[i])) {
    set_music_gain(++i);
    play_bop();
    update_canvas();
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
  if (get("music_looping")) {
    if (pointer(e, i_looping_on)) {
      set("music_looping", false);
      music.set_looping(false);
      update_canvas();
      play_bop();
      return;
    }
  } else {
    if (pointer(e, i_looping_off)) {
      set("music_looping", true);
      music.set_looping(true);
      update_canvas();
      play_bop();
      return;
    }
  }
  play_thud();
};

start();
