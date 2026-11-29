const p = name => {
  if (location.pathname.slice("/init/").length === 0) {
    return "./images/audio/" + name + ".png";
  } else {
    return "../images/audio/" + name + ".png";
  }
};

const [ 
  i_base  ,
  i_bop_0 , i_bop_1 , i_bop_2 , i_bop_3 ,
  i_thud_0, i_thud_1, i_thud_2, i_thud_3 
] = await load([ 
  p("base")  , 
  p("bop_0") , p("bop_1") , p("bop_2") , p("bop_3") , 
  p("thud_0"), p("thud_1"), p("thud_2"), p("thud_3")
]);

function update_canvas() {
  clear_canvas()
  draw(i_base);
}

const control = e => {
  stop();
  return_to_parent();
};

const start = () => {
  update_canvas();
  document.addEventListener("pointerup", control, { signal: ac.signal });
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
