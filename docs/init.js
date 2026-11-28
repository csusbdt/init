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

window.go_to = page => {
  log("go_to " + page);
  if (location.pathname.indexOf("/init") === 0) {
    location = "https://csusbdt.github.io/init/" + page + location.search;
  } else {
    location = page + location.search;
  }
};

window.audio = new AudioContext();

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
  minHeight       : "100vh"      ,
  width           : "100vw"      ,
  boxSizing       : "border-box"
});
  
Object.assign(canvas.style, {
  padding         : 0            ,
  margin          : 0            ,
  maxWidth        : "100%"       ,
  maxHeight       : "100dvh"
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

const pointer_canvas  = document.createElement('canvas');
pointer_canvas.width  = canvas.width;
pointer_canvas.height = canvas.height;
const pointer_context = pointer_canvas.getContext("2d", { willReadFrequently: true });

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
    pointer_context.clearRect(0, 0, 1, 1);
    for (let i = 0; i < images.length; ++i) {
        const img = images[i];
        if (!img) continue;
        // Sample just the 1x1 pixel at (srcX, srcY) into (0, 0)
        pointer_context.drawImage(img, srcX, srcY, 1, 1, 0, 0, 1, 1);
    }
    return pointer_context.getImageData(0, 0, 1, 1).data[3] !== 0;
};

window.play_bop = (gain = .4) => {
  const oscillator  = audio.createOscillator();
  const gain_node   = audio.createGain();
  const start_time  = audio.currentTime;
  const end_time    = start_time + 0.15;
  oscillator.type  = 'sine'; 
  oscillator.frequency.setValueAtTime(300, start_time);
  oscillator.frequency.exponentialRampToValueAtTime(900, end_time);
  gain_node.gain.setValueAtTime(gain, start_time);
  gain_node.gain.setValueAtTime(gain, start_time + 0.03);
  gain_node.gain.exponentialRampToValueAtTime(0.0001, end_time);
  oscillator.connect(gain_node);
  gain_node.connect(audio.destination);
  const ended = new Promise(resolve => {
    oscillator.addEventListener("ended", e => {
      oscillator.disconnect();
      gain_node.disconnect();
      resolve();
    }, { once: true }); 
  });
  oscillator.start(start_time);
  oscillator.stop(end_time);
};

window.play_thud = (gain = 0.6) => {
  const oscillator = audio.createOscillator();
  const gain_node  = audio.createGain();
  const start_time  = audio.currentTime;
  const end_time    = start_time + 0.15;	
  oscillator.type  = 'sine';
  oscillator.frequency.setValueAtTime(130, start_time);
  oscillator.frequency.exponentialRampToValueAtTime(30, end_time);
  gain_node.gain.setValueAtTime(gain, start_time);
  gain_node.gain.exponentialRampToValueAtTime(0.001, end_time);
  oscillator.connect(gain_node);
  gain_node.connect(audio.destination);
  const ended = new Promise(resolve => {
    oscillator.addEventListener("ended", e => {
      oscillator.disconnect();
      gain_node.disconnect();
      resolve();
    }, { once: true }); 
  });
  oscillator.start(start_time);
  oscillator.stop(end_time);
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

function c_music(audio_buffer, on_ended = _ => {}, gain = 0.8, offset = 0, duration = null) {
  this.audio_buffer         = audio_buffer;
  this.on_ended             = on_ended;
  this.gain                 = gain;
  this.offset               = offset;
  if (duration === null) duration = audio_buffer.duration - offset;
  this.duration             = duration;
  this.gain_node            = null;
  this.buffer_source        = null;
  this.time_started         = null;
  this.time_played          = 0;
}

function handle_ended() {
  this.gain_node.disconnect();
  this.gain_node     = null;
  this.buffer_source = null;
  this.time_started  = null;
  this.time_played   = 0;
  this.on_ended();
  //is_music_playing = false;
  //release_wake_lock();
};

c_music.prototype.start = async function() { // start from begining or from paused 
  assert(this.time_started  === null, "time_started null in music.start");
  assert(this.audio_buffer  !== null, "audio_buffer null in music.start");
  if (this.buffer_source !== null) {
    log("buffer_source !== null in music.start");
    return;
  };
  assert(this.offset + this.time_played <= this.duration, "offset + time_played > duration in music.start");
  //log("will call acquire_wake_lock");

  //is_music_playing = true;
  //await ensure_audio_clock_running();
  //await acquire_wake_lock();

  //log("called acquire_wake_lock");
  
  this.gain_node            = audio.createGain();
  this.gain_node.gain.value = this.gain;
  this.gain_node.connect(audio.destination);
  this.buffer_source = audio.createBufferSource();
  this.handle_ended = handle_ended.bind(this);
  this.buffer_source.addEventListener(
    'ended', this.handle_ended
  );
  this.buffer_source.buffer = this.audio_buffer;
  this.buffer_source.connect(this.gain_node);
  this.buffer_source.start(0, this.offset + this.time_played, this.duration - this.time_played);	  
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
	return this.time_played + audio.currentTime - this.time_started;
};

c_music.prototype.stop = async function() {  // pause
  assert(this.time_started !== null, "time_started is null in music.stop");
  this.time_played += audio.currentTime - this.time_started;
  this.time_started = null;
  this.buffer_source.removeEventListener('ended', this.handle_ended);
  this.buffer_source.stop();
  this.buffer_source.disconnect();
  this.gain_node.disconnect();
  this.buffer_source = null;
  this.gain_node     = null;

 // is_music_playing = false;
  //await release_wake_lock();
};

c_music.prototype.set_gain = function(gain) {
  assert(gain >= 0 && gain <= 1, "bad gain value in set_gain");
  this.gain = gain;
  this.gain_node.gain.setTargetAtTime(gain, audio.currentTime, 0.015);
  return this;
};

window.create_music = (audio_buffer, on_ended, gain, offset, duration) => {
  return new c_music(audio_buffer, on_ended, gain, offset, duration);
};

//let i_touch_me = null;
// await new Promise(async (resolve, reject) => {
//   [ i_touch_me, i_please_wait ] = await load(images);
//   await artificial_delay(1);  /////////////////////////////////////////////// remove
//   draw(i_please_wait);
//   await artificial_delay(1);  /////////////////////////////////////////////// remove
//   if (audio.state !== "running") {
//     draw(i_touch_me);
//   } else {
//     clear_canvas();
//     draw(i_touch_me);
//   }
//   resolve();
// });

//////////////////////////////////////////////////////////////////////////////////
//
// app state
//
//////////////////////////////////////////////////////////////////////////////////

let audio_loop_started = false;

function start_audio_loop() {  
  log("in start_audio_loop");
  if (audio.state !== "running") {
    log("returning from start_audio_loop without starting");
    return;
  }
  if (audio_loop_started) return;
  audio_loop_started = true;
  log("audio_loop_started set to true");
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
//let watchdog_id = null;

// const watchdog = () => {
//   if (document.visibilityState === "visible") {
    
//   } else {
//     if (audio.state !== "running") {
      
//     }
//   } 
// };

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

window.addEventListener("pointerup", async () => {
  log("pointerup in init.js");
  setTimeout(async () => {
    if (audio.state === "running") return;
    try { 
      await audio.resume();
      log("audio.state after resume in pointerup handler: " + audio.state);
      if (!audio_loop_started) start_audio_loop();
    } catch { log("resume in pointerup handler threw error"); };
  }, 0);
}, { capture: true });

let images = null;

if (location.pathname === "/" || location.pathname === "/init/") {
  images = [ "./images/touch_me.png", "./images/please_wait.png" ];
} else {
  images = [ "../images/touch_me.png", "../images/please_wait.png" ];
}

const [ i_touch_me, i_please_wait ] = await load(images);
await artificial_delay(1.5);  /////////////////////////////////////////////// remove
clear_canvas();
if (audio.state === "running") draw(i_please_wait);
else draw(i_touch_me);

window.touch_me = false;

// document.addEventListener("visibilitychange", () => {
//   if (document.visibilityState === "visible") {
//     if (audio.state !== "running") {
//       clear_canvas();
//       draw(i_touch_me);
//       touch_me = true;
//     }
//   }
// });

if (gate !== null) {
  await gate;
  gate = null;
}

// TODO: move this to user code or omit altogether
//
// audio.addEventListener("statechange", () => {
//   log("statechange to " + audio.state);
//   if (audio.state === "running") {
//     // start loop
//   } else if (audio.state === "closed") {
//     throw new Error("audio closed");
//   } else {
//     // stop loop
//   }
// });

// setInterval(() => {
//   if (document.visibilityState === "visible" && audio.state !== "running") {
//     try { 
//       audio.resume();
//       if (!audio_loop_started) start_audio_loop();
//     } catch { log("resume threw error"); };
//   } else if (document.visibilityState === "hidden" && audio.state === "running") {
//     try { audio.suspend(); } catch { log("suspend threw error"); };
//   }
// }, 1000);

// if (audio.state !== "running") {
//   log("waiting for pointerup");
//   await new Promise((resolve, reject) => {
//     audio.addEventListener("statechange", () => {
//       if (audio.state === "running") {
//         resolve();
//       } else {
//         reject(audio.state);
//       }
//     }, { once: true });
//     audio.resume().catch(e => { log("resume failed"); });
//     if (!audio_loop_started) start_audio_loop();
//   });
// }

log("in init.js, audio.state = " + audio.state);

/*

//window.ac = new AbortController();


// window.want_lock  = false;
// window.want_loop  = false;
// window.want_audio = false;

// let watchdog_id    = null;
// let starting_audio = false;


// function start_watchdog() {
//   log("start_watchdog, state === " + document.visibilityState);
//   if (watchdog_id === null) {
//     watchdog();
//     watchdog_id = setInterval(watchdog, 1000);
//   }
// }

// function stop_watchdog() {
//   log("stop_watchdog, state === " + document.visibilityState);
//   if (watchdog_id !== null) {
//     clearInterval(watchdog_id);
//     watchdog_id = null;
//   }
// }

// // runs before bfcache freeze or navigation:
// window.addEventListener("pagehide", () => {
//   stop_watchdog();
//   //stopAnimationLoop();
//   // releaseWakeLock();
//   // if (audioCtx.state === "running") {
//   //   audioCtx.suspend().catch(() => {});
//   // }
// });

// // runs on initial page load and bfcache restoration:
// window.addEventListener("pageshow", () => {
//   start_watchdog();
//   // if (!isUserPaused && document.visibilityState === "visible") {
//   //   if (wantsWakeLock && wakeLock === null) requestWakeLock();
//   //   if (audioCtx.state !== "running") {
//   //     audioCtx.resume().catch(() => {});
//   //     play_bop(0);
//   //   }
//   //   startAnimationLoop();
//   // }
// });


/*
///////////////////////////////////////////////////////////////////////////////
//
// app state management
//
///////////////////////////////////////////////////////////////////////////////

// ============================================================================
// 1. STATE & AUDIO CONTEXT INITIALIZATION
// ============================================================================
const AudioCtxClass = window.AudioContext || window.webkitAudioContext;
const audioCtx = new AudioCtxClass();

let loopId = null;
let watchdogId = null;
let previousHeartbeat = 0;

let isUserPaused = true;     // Starts paused until user initiates playback
let wakeLock = null;
let wantsWakeLock = false;
let isRequestingLock = false;

window.loop = null;

// ============================================================================
// 2. SCREEN WAKE LOCK MANAGEMENT
// ============================================================================
async function requestWakeLock() {
  if (!("wakeLock" in navigator)) return;
  if (!wantsWakeLock || wakeLock !== null || isRequestingLock) return;
  if (document.visibilityState !== "visible") return;

  isRequestingLock = true;
  try {
    const sentinel = await navigator.wakeLock.request("screen");
    wakeLock = sentinel;

    sentinel.addEventListener("release", () => {
      if (wakeLock === sentinel) {
        wakeLock = null;
      }
    });
  } catch (err) {
    // Silently ignore rejections (e.g., if OS requires a fresh user gesture)
    wakeLock = null;
  } finally {
    isRequestingLock = false;
  }
}

async function releaseWakeLock() {
  if (wakeLock !== null) {
    try {
      await wakeLock.release();
    } catch (err) {
      // Ignore if already released by OS
    }
    wakeLock = null;
  }
}

// ============================================================================
// 3. ANIMATION LOOP (SYNCED TO AUDIO CLOCK)
// ============================================================================
function renderLoop(timestamp) {
  // Immediately halt visual loop if audio stops advancing or page hides
  if (audioCtx.state !== "running" || document.visibilityState !== "visible" || isUserPaused) {
    stopAnimationLoop();
    return;
  }

  previousHeartbeat = performance.now();

  // --- YOUR VISUAL RENDERING / SYNC LOGIC USING audioCtx.currentTime GOES HERE ---
  if (window.loop) loop(audioCtx.currentTime);
  
  loopId = requestAnimationFrame(renderLoop);
}

function startAnimationLoop() {
  if (loopId !== null || isUserPaused) return;
  if (document.visibilityState !== "visible" || audioCtx.state !== "running") return;

  previousHeartbeat = performance.now();
  loopId = requestAnimationFrame(renderLoop);
}

function stopAnimationLoop() {
  if (loopId !== null) {
    cancelAnimationFrame(loopId);
    loopId = null;
  }
}

// ============================================================================
// 4. WATCHDOG FALLBACK
// ============================================================================
function runWatchdogTick() {
  try {
    if (document.visibilityState !== "visible" || isUserPaused) return;

    // 1. Re-acquire wake lock if OS silently dropped it
    if (wantsWakeLock && wakeLock === null) {
      requestWakeLock();
    }

    // 2. Recover AudioContext if interrupted/suspended by OS
    if (audioCtx.state === "suspended" || audioCtx.state === "interrupted") {
      audioCtx.resume().catch(() => {});
      play_bop(0);
      return; // 'statechange' listener will trigger startAnimationLoop()
    }

    // 3. Restart rAF loop if audio is running but visual frames stalled (>500ms)
    if (audioCtx.state === "running") {
      const timeSinceLastFrame = performance.now() - previousHeartbeat;
      const isStalled = loopId === null || timeSinceLastFrame > 500;

      if (isStalled) {
        stopAnimationLoop();
        startAnimationLoop();
      }
    }
  } catch (err) {
    // Prevent unexpected errors from aborting recovery logic
  }
}

function startWatchdog() {
  if (watchdogId !== null) return;
  watchdogId = setInterval(runWatchdogTick, 1000);
  runWatchdogTick(); // Run an immediate check
}

function stopWatchdog() {
  if (watchdogId !== null) {
    clearInterval(watchdogId);
    watchdogId = null;
  }
}

window.start_watchdog = () => {
//  return startSession();
  return startWatchdog();
};

// ============================================================================
// 5. PLAY / PAUSE CONTROLS (CALL THESE FROM YOUR UI HANDLERS)
// ============================================================================
async function startSession() {
  isUserPaused = false;
  wantsWakeLock = true;

  startWatchdog();

  // Synchronous gesture unlock & recovery
  const tasks = [];
  if (audioCtx.state !== "running") {
    tasks.push(audioCtx.resume().catch(() => {}));
  }
  if (wakeLock === null) {
    tasks.push(requestWakeLock());
  }

  await Promise.all(tasks);
  startAnimationLoop();
}

async function pauseSession() {
  isUserPaused = true;
  wantsWakeLock = false;

  stopAnimationLoop();

  const tasks = [releaseWakeLock()];
  if (audioCtx.state === "running") {
    tasks.push(audioCtx.suspend().catch(() => {}));
  }

  await Promise.all(tasks);
}

// ============================================================================
// 6. LIFECYCLE & GESTURE RECOVERY LISTENERS
// ============================================================================
// React immediately when AudioContext transitions to/from 'running'
audioCtx.addEventListener("statechange", () => {
  if (audioCtx.state === "running" && !isUserPaused && document.visibilityState === "visible") {
    startAnimationLoop();
  } else {
    stopAnimationLoop();
  }
});

// Handle tab switching and screen wake
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") {
    startWatchdog();
    if (!isUserPaused) {
      if (wantsWakeLock && wakeLock === null) requestWakeLock();
      if (audioCtx.state === "suspended" || audioCtx.state === "interrupted") {
        audioCtx.resume().catch(() => {});
      }
      startAnimationLoop();
    }
  } else {
    stopAnimationLoop();
  }
});

// Clean teardown before bfcache freeze or navigation
window.addEventListener("pagehide", () => {
  stopWatchdog();
  stopAnimationLoop();
  releaseWakeLock();
  if (audioCtx.state === "running") {
    audioCtx.suspend().catch(() => {});
  }
});

// Unified initialization for both initial page load and bfcache restoration
window.addEventListener("pageshow", () => {
  startWatchdog();
  if (!isUserPaused && document.visibilityState === "visible") {
    if (wantsWakeLock && wakeLock === null) requestWakeLock();
    if (audioCtx.state !== "running") {
      audioCtx.resume().catch(() => {});
      play_bop(0);
    }
    startAnimationLoop();
  }
});

// Gesture fallback: recovers audio & wakeLock on next tap if OS blocked background resume
document.addEventListener("pointerup", () => {
  if (!isUserPaused && document.visibilityState === "visible") {
    if (audioCtx.state !== "running") {
      audioCtx.resume().catch(() => {});
      play_bop(0);
    }
    if (wantsWakeLock && wakeLock === null) {
      requestWakeLock();
    }
    startAnimationLoop();
  }
}, { capture: true });



///////////////////////////////////////////////////////////////////////////////
//
// canvas
//
///////////////////////////////////////////////////////////////////////////////


window.dirty = false;

window.addEventListener('resize', () => { 
  window.dirty = true; 
}, { signal: ac.signal });


window.loop = null;

window.start_session = async () => {
//  return startSession();
  return startWatchdog();
};


window.go_to = page => {
  if (location.pathname.indexOf("/webcomics") === 0) {
    location = "https://csusbdt.github.io/webcomics/" + page + location.search;
  } else {
    location = page + location.search;
  }
};

///////////////////////////////////////////////////////////////////////////////////
//
// animation
//
///////////////////////////////////////////////////////////////////////////////////

const updatables       = [];
const drawables        = [];
const touchables       = [];

window.g_z_index       = 10;   // default z-index for ordering draw operations
window.g_delay         = 1/8;  // default duration of a c_delay instance
window.g_duration      = 1/8;  // default duration of a frame of animation
window.g_start_touches = null; // If not null, called when touchables are cleared.



window.add_drawable = function(o) {
  assert('z_index' in o, "missing z_index in add_drawable");
  if (drawables.includes(o)) return;
  dirty = true;
  for (let i = drawables.length; i > 0; --i) {
    if (o.z_index >= drawables[i - 1].z_index) {
      drawables.splice(i, 0, o);
      return;
    }
  }
  drawables.unshift(o);
};

// window.g_clear_drawables = function() {
// 	g_drawables.length = 0;
// 	g_dirty = true;
// };

window.remove_drawable = function(o) {
  const i = drawables.indexOf(o);
  if (i !== -1) {
    drawables.splice(i, 1);
    dirty = true;
  }
};

window.add_updatable = function(o) {
  if (updatables.includes(o)) return;
  updatables.push(o);
};

window.remove_updatable = function(o) {
  const i = updatables.indexOf(o);
  if (i !== -1) {
    updatables.splice(i, 1);
  }
};

window.add_touchable = function(o) {
  if (touchables.includes(o)) return;
  touchables.push(o);
};

// window.g_unshift_touchable = function(o) {
// 	touchables.unshift(o);
// };

window.clear_touchables = function() {
  touchables.length = 0;
};

window.remove_touchable = function(o) {
  const i = touchables.indexOf(o);
  if (i !== -1) {
    touchables.splice(i, 1);
  }
};

window.stop_stop_sets = function(...stop_sets) {
	stop_sets.forEach(stop_set => {
		stop_set.forEach(o => {
			if (typeof(o) !== 'function') o.stop();
		});
	});
};

window.start_start_sets = function(...start_sets) {
	start_sets.forEach(start_set => {
		start_set.forEach(o => {
			if (typeof(o) === 'function') {
				o();
			} else if ('play' in o) {
				o.play();
			} else {
				o.start();
			}
		});
	});
};

await wait_for_pointer_up();

clear_canvas();
draw(i_please_wait);

*/
