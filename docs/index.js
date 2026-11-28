await import("../init.js" + window.location.search);

assert(audio.state === "running", "audio not running in index.js for " + location.pathname);

await artificial_delay(3);

const [ i_el_capitan ] = await load([ "./images/el_capitan.png" ]);

clear_canvas();
draw(i_el_capitan);

document.addEventListener("pointerup", e => {
  if (pointer(e, i_el_capitan)) {
    go_to("./el_capitan");
  } else {
    play_thud();
  }
});
