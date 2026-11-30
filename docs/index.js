await import("./init.js" + window.location.search);

assert(audio.state === "running", "audio not running in index.js for " + location.pathname);

const [ i_el_capitan ] = await load([ "./images/el_capitan.png" ]);

clear_canvas();
draw(i_el_capitan);

document.addEventListener("pointerup", e => {
  if (pointer(e, i_el_capitan)) {
    ac.abort();
    play_bop().then(() => goto("./el_capitan"));
  } else {
    play_thud();
  }
});
