const p = name => {
  if (location.pathname.slice("/init/").length === 0) {
    return "/init/images/audio/" + name + ".png";
  } else {
    return "/images/audio/" + name + ".png";
  }
};

const [ 
  i_base  , i_done  ,
  i_bop_0 , i_bop_1 , i_bop_2 , i_bop_3 ,
  i_thud_0, i_thud_1, i_thud_2, i_thud_3 
] = await load([ 
  p("base")  , p("done")  ,
  p("bop_0") , p("bop_1") , p("bop_2") , p("bop_3") , 
  p("thud_0"), p("thud_1"), p("thud_2"), p("thud_3")
]);

const i_bops  = [ i_bop_0 , i_bop_1 , i_bop_2 , i_bop_3  ];
const i_thuds = [ i_thud_0, i_thud_1, i_thud_2, i_thud_3 ];

assert(app_get("gain_bop_length" ) === i_bops  .length);
assert(app_get("gain_thud_length") === i_thuds .length);

let gain_bop_i  = app_get("gain_bop_i" , 1);
let gain_thud_i = app_get("gain_thud_i", 1);

function update_canvas() {
  clear_canvas()
  draw(i_bops [gain_bop_i ]);
  draw(i_thuds[gain_thud_i]);
  draw(i_done);
  draw(i_base);
}

const control = e => {
  if (pointer(e, i_done)) {
    play_bop()
    stop();
    return;
  } 
  let hit = false;
  i_bops.forEach((img, i) => {
    if (pointer(e, img)) {
      gain_bop_i = i;
      app_set("gain_bop_i", gain_bop_i);
      play_bop();
      hit = true;
      update_canvas();
      return;
    }
  });
  if (hit) { play_bop(); return; }
  i_thuds.forEach((img, i) => {
    if (pointer(e, img)) {
      gain_thud_i = i;
      app_set("gain_thud_i", gain_thud_i);
      play_thud();
      hit = true;
      update_canvas();
      return;
    }
  });
  if (!hit) play_thud();
};

const start = () => {
  update_canvas();
  document.addEventListener("pointerup", control);
//  document.addEventListener("pointerup", control, { signal: ac.signal });
};

const stop = () => {
  document.removeEventListener("pointerup", control);
  return_to_parent();
};

let return_to_parent = null;

export default function(parent_control) {
  return_to_parent = parent_control;
  start();
}
