await import("./init.js" + window.location.search);

const [ 
  i_el_capitan 
//  i_stars_and_stripes 
] = await load([ 
  "./images/el_capitan.png" 
//  "./images/stars_and_stripes.png" 
]);

clear_canvas();
draw(i_el_capitan);
//draw(i_stars_and_stripes);

document.addEventListener("pointerup", e => {
  if (pointer(e, i_el_capitan)) {
    play_bop().then(() => go_to("el_capitan"));
  // } else if (pointer(e, i_stars_and_stripes)) {
  //   play_bop().then(() => go_to("stars_and_stripes"));
  } else {
    play_thud();
  }
});
