// In your vanilla JS UI module (only active on localhost)
if (location.hostname === 'localhost' || location.hostname === '127.0.0.1') {
  window.__TEST_UI_TARGETS__ = () => {
    // Return normalized (0.0 to 1.0) or internal canvas coordinates of your interactive items
    return interactiveItems.map(item => ({
      id: item.id,
      x: item.x + item.width / 2,
      y: item.y + item.height / 2
    }));
  };
}

//window.ac = new AbortController();

window.log = (msg) => { console.log(msg); };

window.assert = (condition, msg = "assertion failed") => { 
  if (!condition) {
    log(msg);
    console.trace();
    throw new Error(msg);
  }
};

window.artificial_delay = async t => {
  return new Promise((resolve, reject) => { 
    log("artificial_delay " + t + " seconds");
    setTimeout(resolve, t * 1000); 
  });
};

let state = null;

const initial_state = {
  version          : '1',
  gain_bop_i       : 2  ,
  gain_bop_length  : 4  ,
  gain_thud_i      : 2  ,
  gain_thud_length : 4  
};

const save_state = _ => {
	localStorage.setItem('init', JSON.stringify(state));
};

if (localStorage.getItem('init') === null) {
	state = structuredClone(initial_state);
	save_state();		
} else {
	state = JSON.parse(localStorage.getItem('init'));
	if (state.version !== initial_state.version) {
		state = structuredClone(initial_state);
		save_state();		
		location.replace(window.location.origin + window.location.search); 
	}
}

window.app_get = (key, def) => {
  if (!(key in state)) { state[key] = def; save_state(); }
  return state[key];
};

window.app_set = (key, value = true) => {
  state[key] = value;
  save_state();
};

window.get = (key, def) => {
  const page = window.location.pathname;
  if (!(page in state)) { 
    state[page] = {};
    state[page][key] = def;
    save_state(); 
  } else if (!(key in state[page])) {
    state[page][key] = def;
    save_state();
  }
  return state[page][key];
};

window.set = (key, value = true) => {
	const page = window.location.pathname;
	if (!(page in state)) state[page] = {};	
	state[page][key] = value;
	save_state();
};

window.go_up = page => {  
  location.href = "../" + location.search;
};

window.go_to = page => {  
  location.href = location.pathname + page + "/" + location.search;
};

window.audio = new AudioContext();

if (location.hostname === 'localhost') {
  window.__AUDIO_CTX__ = audio;
}

const canvas          = document.createElement('canvas');
canvas.width          = 1920;
canvas.height         = 1080;
window.canvas_context = canvas.getContext('2d', { alpha: false });
const bg_color        = "#FAF9F6";
document.body.appendChild(canvas);

Object.assign(document.body.style, {
  margin          : 0            ,
  padding         : 0            ,
  backgroundColor : bg_color     ,  
  display         : "flex"       ,
  justifyContent  : "center"     ,
  alignItems      : "center"     ,
  height          : "100dvh"     ,
  width           : "100vw"      ,
  overflow        : "hidden"     ,
  boxSizing       : "border-box"
});
  
Object.assign(canvas.style, {
  padding         : 0            ,
  margin          : 0            ,
  maxWidth        : "100%"       ,
  maxHeight       : "100dvh"     ,
  touchAction: "none"            ,
  webkitUserSelect: "none"       ,
  userSelect: "none"             ,
  webkitTouchCallout: "none"
});

window.clear_canvas = () => {
  canvas_context.fillStyle = bg_color;
  canvas_context.fillRect(0, 0, canvas.width, canvas.height);
};

clear_canvas();

window.draw = images => {
  if (!Array.isArray(images)) images = [ images ];
  images.forEach(image => canvas_context.drawImage(image, 0, 0));
};

const hit_canvas  = document.createElement('canvas');
hit_canvas.width  = canvas.width;
hit_canvas.height = canvas.height;
const hit_context = hit_canvas.getContext("2d", { willReadFrequently: true });

window.pointer = (e, images) => {
    if (!images) return false;
    if (!Array.isArray(images)) images = [images];
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const srcX = Math.floor((e.clientX - rect.left) * scaleX);
    const srcY = Math.floor((e.clientY - rect.top) * scaleY);
    if (srcX < 0 || srcY < 0 || srcX >= canvas.width || srcY >= canvas.height) {
        return false;
    }
    hit_context.clearRect(0, 0, 1, 1);
    for (let i = 0; i < images.length; ++i) {
        const img = images[i];
        if (!img) continue;
        // Sample just the 1x1 pixel at (srcX, srcY) into (0, 0)
        hit_context.drawImage(img, srcX, srcY, 1, 1, 0, 0, 1, 1);
    }
    return hit_context.getImageData(0, 0, 1, 1).data[3] !== 0;
};

window.music_gain_node = audio.createGain();
window.sfx_gain_node   = audio.createGain();
music_gain_node .connect(audio.destination);
sfx_gain_node   .connect(audio.destination);

window.set_music_gain = (music_gain_i, music_gain_length) => {
  app_set("music_gain_i"  , music_gain_i  );
  app_set("music_gain_length", music_gain_length);
  const music_gain = Math.pow(music_gain_i / music_gain_length, 2);
  if (audio.state === "running") {
    music_gain_node.gain.setTargetAtTime(music_gain, audio.currentTime, 0.015);
  } else {
    music_gain_node.gain.value = music_gain;
  }
};

window.set_play_bop_gain = (gain_bop_i, gain_bop_length) => {
  app_set("gain_bop_i"  , gain_bop_i);
  app_set("gain_bop_length", gain_bop_length);
};

window.play_bop = async () => {
  const gain         = Math.pow(app_get("gain_bop_i") / app_get("gain_bop_length"), 2);
  const oscillator   = audio.createOscillator();
  const gain_node    = audio.createGain();
  const start_time   = audio.currentTime;
  const end_time     = start_time + 0.15;
  oscillator.type    = 'sine'; 
  oscillator.frequency.setValueAtTime(300, start_time);
  oscillator.frequency.exponentialRampToValueAtTime(900, end_time);
  gain_node.gain.setValueAtTime(gain, start_time);
  gain_node.gain.setValueAtTime(gain, start_time + 0.03);
  gain_node.gain.exponentialRampToValueAtTime(0.0001, end_time);
  oscillator.connect(gain_node);
  gain_node.connect(sfx_gain_node);
  const ended = new Promise(resolve => {
    oscillator.addEventListener("ended", e => {
      oscillator.disconnect();
      gain_node.disconnect();
      resolve();
    }, { once: true }); 
  });
  oscillator.start(start_time);
  oscillator.stop(end_time);
  await ended;
};

window.set_play_thud_gain = (gain_thud_i, gain_thud_length) => {
  app_set("gain_thud_i"      , gain_thud_i);
  app_set("gain_thud_length" , gain_thud_length);
};

window.play_thud = async () => {
  const gain        = Math.pow(app_get("gain_thud_i") / app_get("gain_thud_length"), 2);
  const oscillator  = audio.createOscillator();
  const gain_node   = audio.createGain();
  const start_time  = audio.currentTime;
  const end_time    = start_time + 0.15;	
  oscillator.type   = 'sine';
  oscillator.frequency.setValueAtTime(130, start_time);
  oscillator.frequency.exponentialRampToValueAtTime(30, end_time);
  gain_node.gain.setValueAtTime(gain, start_time);
  gain_node.gain.exponentialRampToValueAtTime(0.001, end_time);
  oscillator.connect(gain_node);
  gain_node.connect(sfx_gain_node);
  const ended = new Promise(resolve => {
    oscillator.addEventListener("ended", e => {
      oscillator.disconnect();
      gain_node.disconnect();
      resolve();
    }, { once: true }); 
  });
  oscillator.start(start_time);
  oscillator.stop(end_time);
  await ended;
};

window.i_please_wait = null;

window.load = async (urls) => {
  if (!Array.isArray(urls)) urls = [ urls ];
  if (window.i_please_wait !== null) {
    clear_canvas();
    draw(i_please_wait);
  }
  return await Promise.all(urls.map(async url => {
    if (url.endsWith(".png")) {
      const image = new Image();
      image.src = url;
      await image.decode();
      return image;
    } else if (url.endsWith(".mp3")) {
      const response     = await fetch(url);
      if (!response.ok) throw new Error(`fetch audio failed ${response.status}`);
      const array_buffer = await response.arrayBuffer();
      const audio_buffer = await audio.decodeAudioData(array_buffer);
      return audio_buffer;
    }
  }));
};

//////////////////////////////////////////////////////////////////////////////////
//
// music
//
//////////////////////////////////////////////////////////////////////////////////

function c_music(audio_buffer, on_ended = _ => {}, gain = 1.0, looping = false) {
  this.audio_buffer         = audio_buffer;
  this.on_ended             = on_ended;
  this.gain                 = gain;
  this.gain_node            = null;
  this.buffer_source        = null;
  this.time_started         = null;
  this.time_played          = 0;
  this.looping              = looping;
}

c_music.prototype.set_looping = function(looping = true) {
  this.looping = looping;
  if (this.buffer_source !== null) {
    this.buffer_source.loop = looping;
  }
};

c_music.prototype.get_looping = function() {
  return this.looping;
};

function handle_ended() {
  this.gain_node.disconnect();
  this.gain_node     = null;
  this.buffer_source = null;
  this.time_started  = null;
  this.time_played   = 0;
  this.on_ended();
};

c_music.prototype.start = async function() { // start from begining or from paused 
  assert(this.time_started  === null, "time_started null in music.start");
  assert(this.audio_buffer  !== null, "audio_buffer null in music.start");
  if (this.buffer_source !== null) {
    log("buffer_source !== null in music.start");
    return;
  };
  this.gain_node            = audio.createGain();
  this.gain_node.gain.value = this.gain;
  this.gain_node.connect(music_gain_node);
  this.buffer_source = audio.createBufferSource();
  this.handle_ended = handle_ended.bind(this);
  this.buffer_source.addEventListener(
    'ended', this.handle_ended
  );
  this.buffer_source.loop   = this.looping;
  this.buffer_source.buffer = this.audio_buffer;
  this.buffer_source.connect(this.gain_node);
  this.buffer_source.start(0, this.time_played);
  this.time_started = audio.currentTime;
};

c_music.prototype.playing = function() {
  return this.buffer_source !== null;
};

c_music.prototype.paused = function() {
  return this.buffer_source === null && this.time_played > 0;
};

c_music.prototype.time = function() {
  if (this.time_started === null) return 0;
  const elapsed = audio.currentTime - this.time_started;
  const time_played = (this.time_played + elapsed) % this.audio_buffer.duration;
  return time_played;
};

c_music.prototype.stop = async function() {  // pause
  assert(this.time_started !== null, "time_started is null in music.stop");
  const elapsed = audio.currentTime - this.time_started;
  this.time_played = (this.time_played + elapsed) % this.audio_buffer.duration;
  this.time_started = null;
  this.buffer_source.removeEventListener('ended', this.handle_ended);
  this.buffer_source.stop();
  this.buffer_source.disconnect();
  this.gain_node.disconnect();
  this.buffer_source = null;
  this.gain_node     = null;
};

c_music.prototype.set_gain = function(gain) {
  assert(gain >= 0 && gain <= 1, "bad gain value in set_gain");
  this.gain = gain;
  if (this.gain_node !== null) {
    this.gain_node.gain.setTargetAtTime(this.gain, audio.currentTime, 0.015);
  }
  return this;
};

window.create_music = (audio_buffer, on_ended, gain, looping) => {
  return new c_music(audio_buffer, on_ended, gain, looping);
};

//////////////////////////////////////////////////////////////////////////////////
//
// wake lock
//
//////////////////////////////////////////////////////////////////////////////////

let wakeLock = null;
let shouldKeepAwake = false;

async function acquireWakeLock() {
  if (!("wakeLock" in navigator) || document.visibilityState !== "visible") {
    return;
  }

  try {
    // Prevent duplicate requests if already active
    if (wakeLock && !wakeLock.released) return;

    wakeLock = await navigator.wakeLock.request("screen");
    wakeLock.addEventListener("release", () => {
      wakeLock = null;
    });
  } catch (err) {
    // Fails if battery saver is active, permissions deny it, or tab isn't active
    console.warn(`Wake lock failed (${err.name}): ${err.message}`);
  }
}

window.enable_wake_lock = async function() {
  log("enable_wake_lock");
  shouldKeepAwake = true;
  await acquireWakeLock();
};

window.disable_wake_lock = async function() {
  log("disable_wake_lock");
  shouldKeepAwake = false;
  if (wakeLock) {
    await wakeLock.release();
    wakeLock = null;
  }
};

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && shouldKeepAwake) {
    acquireWakeLock();
  }
});
//}, { signal: ac.signal });


//////////////////////////////////////////////////////////////////////////////////
//
// app state
//
//////////////////////////////////////////////////////////////////////////////////

let audio_loop_started = false;

function start_audio_loop() {
  if (audio.state !== "running") return;
  if (audio_loop_started) return;
  audio_loop_started = true;
  const buffer = audio.createBuffer(1, 1, audio.sampleRate);
  const source = audio.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  const silence = audio.createGain();
  silence.gain.value = 0;
  source.connect(silence);
  silence.connect(audio.destination);
  source.start();
}

let gate = null;

if (audio.state === "running") {
  start_audio_loop();
} else {
  gate = new Promise((resolve, reject) => {
    const gate_id = setInterval(() => {
      if (audio.state === "running") {
        clearInterval(gate_id);
        resolve();
      }
    }, 100);
  });
}

let images = null;

if (location.pathname.indexOf("/init/") === 0) {
  images = [ "/init/images/touch_me.png", "/init/images/please_wait.png" ];
} else {
  images = [ "/images/touch_me.png", "/images/please_wait.png" ];
}

let i_touch_me = null;
window.i_please_wait = null;

[ i_touch_me, i_please_wait ] = await load(images);

let on_touch_me = null;

window.addEventListener("pointerup", async () => {
  if (audio.state === "running") return;
  try { 
    await audio.resume();
    if (!audio_loop_started) start_audio_loop();
    if (on_touch_me !== null) {
      on_touch_me();
    }
  } catch { log("resume in pointerup handler threw error"); };
}, { capture: true });
//}, { capture: true, signal: ac.signal });

if (audio.state !== "running") {
  draw(i_touch_me);
  await new Promise((resolve, reject) => {
    on_touch_me = resolve;
  });
}
