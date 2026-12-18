// Coordonate în pixeli din scanări, în ordinea de sus în jos.
// Centrul ferestrei, lățime, înălțime, centrul corespondent pe pagina 3 la M16.
const rows = [
 [1337,150,48,30,1648,76],
 [981,178,48,28,1189,103],
 [911,204,46,27,1102,134],
 [1437,230,46,28,1766,175],
 [812,255,48,29,980,203],
 [1333,281,46,28,1642,239],
 [900,304,68,28,1088,265],
 [1004,329,48,28,1221,299],
 [1380,355,47,29,1704,331],
 [1044,379,46,28,1269,365],
 [1274,404,48,29,1572,397],
 [591,431,48,28,697,427],
 [728,456,56,28,871,459],
 [1273,480,48,28,1566,496],
 [1003,531,47,28,1218,558],
 [1573,556,47,29,1952,592],
 [1316,581,46,27,1621,623],
 [1142,606,47,28,1397,654],
 [1601,633,48,29,1988,695],
 [1002,657,48,28,1220,719],
 [595,683,45,28,694,750],
 [676,708,67,28,800,787],
 [1290,735,47,29,1594,818],
 [1445,758,47,28,1781,854],
 [727,803,66,61,866,904],
 [1206,847,47,28,1483,966],
 [1040,868,46,27,1265,996],
 [1545,895,49,29,1916,1027],
 [896,919,57,29,1079,1055],
 [1340,947,48,29,1656,1096],
 [810,971,49,28,969,1124],
 [913,996,47,28,1105,1154],
 [1226,1046,46,28,1506,1224],
 [1474,1071,48,28,1821,1258],
 [983,1099,48,28,1192,1287],
 [1483,1146,46,28,1826,1357],
 [1581,1174,48,29,1962,1389],
 [929,1226,56,28,1126,1449],
 [1238,1249,56,28,1517,1481],
 [951,1277,65,28,1154,1510],
 [1100,1301,58,28,1345,1547],
 [1347,1325,57,28,1662,1579],
 [757,1351,67,28,902,1605]
];

const get = id => document.getElementById(id);
const board = get('board'), view = get('view'), size = get('size');
const slide = get('slide'), face = get('face');
const diameters = [3,4,5,6,8,10,12,14,16,18,20,22,24,27,30,33,36,39,42,45,48];
const pitch = 81.9 * .78;
let position = 8, zoom = 1, drag = null;

async function scan(page) {
  const img = new Image();
  const ready = new Promise((ok,fail)=>{img.onload=ok;img.onerror=fail;});
  img.src = page + '.jpg';
  await ready;
  return img;
}

async function assemble() {
  const [yellow, white] = await Promise.all([scan(2), scan(3)]);
  const fixed = face.getContext('2d');
  fixed.drawImage(yellow,0,0);
  for (const [x,y,w,h] of rows) fixed.clearRect(Math.floor(x-w/2),Math.floor(y-h/2),w,h);
  fixed.globalCompositeOperation = 'destination-out';
  fixed.fill(new Path2D('M0 564 L47 611 C225 621 225 858 49 868 L0 917Z M2410 564 L2358 615 C2170 620 2170 867 2353 872 L2410 924Z'));

  // Redresarea se face o singură dată. Toate rândurile se deplasează apoi împreună.
  const ctx = slide.getContext('2d');
  ctx.translate(845,0);
  const side = document.createElement('canvas');
  side.width = slide.width;
  side.height = slide.height;
  side.className='edges';
  side.getContext('2d').drawImage(white,896,96,2399,1300);
  const mask=document.createElement('div');
  mask.className='mask';
  mask.append(side);
  slide.after(mask);
  side.style.transform=slide.style.transform;
  ctx.drawImage(white,51,96,2399,1300);
  for (const [x,y,w,h,u,v] of rows) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(-845,y-Math.ceil(h/2),4100,h);
    ctx.clip();
    ctx.fillStyle = '#fff9ed';
    ctx.fillRect(-845,y-32,4100,64);
    ctx.translate(x,y);
    ctx.scale(.78,.74);
    ctx.transform(1,0,-.003,1,0,0);


    // Izolăm banda tipărită pentru a exclude fragmente din rândurile vecine.
    const half = h>40 ? 32 : 15;
    ctx.beginPath();
    ctx.rect(-u,-half,white.width,2*half);
    ctx.clip();
    ctx.transform(1,-.004,0,1,0,0);
    ctx.translate(-u,-v);
    ctx.drawImage(white,0,0);
    ctx.restore();
  }
}
assemble().catch(()=>get('hint').textContent='Nu s-au putut încărca imaginile 2.jpg și 3.jpg.');

diameters.forEach(d=>size.add(new Option('M'+d)));
function move(p, snap=true) {
  position = Math.max(0,Math.min(20,snap ? Math.round(p) : p));
  slide.style.transform = 'translateX('+((8-position)*pitch/41)+'%)';
  const edges=board.querySelector('.edges');
  if(edges) edges.style.transform=slide.style.transform;
  size.selectedIndex = Math.round(position);
  get('prev').disabled = position===0;
  get('next').disabled = position===20;
  face.setAttribute('aria-label','Piulițe '+size.value);
}
move(8);
size.onchange = ()=>move(size.selectedIndex);
get('prev').onclick = ()=>move(position-1);
get('next').onclick = ()=>move(position+1);
window.onkeydown = e=>{
  if(e.target===size || e.altKey || e.ctrlKey) return;
  if(['ArrowLeft','ArrowRight'].includes(e.key)){
    e.preventDefault();
    move(position+(e.key==='ArrowRight'?1:-1));
  }
};

function resize(z=zoom, focus=null){
  const cx=(view.scrollLeft+view.clientWidth/2)/view.scrollWidth;
  const cy=(view.scrollTop+view.clientHeight/2)/view.scrollHeight;
  zoom=Math.min(5,Math.max(1,z));
  board.style.width=Math.min(view.clientWidth,view.clientHeight*2410/1482)*zoom+'px';
  if(focus){
    const r=board.getBoundingClientRect();
    view.scrollLeft+=r.left+focus.u*r.width-focus.x;
    view.scrollTop+=r.top+focus.v*r.height-focus.y;
  }else{
    view.scrollLeft=cx*view.scrollWidth-view.clientWidth/2;
    view.scrollTop=cy*view.scrollHeight-view.clientHeight/2;
  }
  get('zoom').textContent=Math.round(100*zoom)+'%';
  get('minus').disabled=zoom===1;
  get('plus').disabled=zoom===5;
  get('hint').textContent=zoom>1?'Trage desenul pentru panoramare sau o fereastră albă pentru reglaj.':'Trage orizontal pentru a schimba diametrul sau folosește tastele ← →.';
}
get('minus').onclick=()=>resize(zoom-.5);
get('plus').onclick=()=>resize(zoom+.5);
get('zoom').onclick=()=>resize(1);
window.onresize=()=>resize();
resize();

const fingers=new Map();
let pinch=null;
function measure(){
  const [a,b]=fingers.values();
  return {x:(a.clientX+b.clientX)/2,y:(a.clientY+b.clientY)/2,
    distance:Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))};
}
function startPinch(){
  const p=measure(), r=board.getBoundingClientRect();
  pinch={zoom,distance:p.distance,u:(p.x-r.left)/r.width,v:(p.y-r.top)/r.height};
}
view.onpointerdown=e=>{
  if(e.target===size || e.button!==0) return;
  if(e.pointerType==='touch'){
    fingers.set(e.pointerId,e);
    view.setPointerCapture(e.pointerId);
    if(fingers.size>=2){
      if(drag && !drag.pan) move(drag.start);
      drag=null;
      if(fingers.size===2) startPinch();
      return;
    }
  }
  if(drag || pinch || !board.contains(e.target)) return;
  const r=board.getBoundingClientRect(), scale=2410/r.width;
  const px=(e.clientX-r.left)*scale, py=(e.clientY-r.top)*scale;
  const pan=zoom>1 && !rows.some(([x,y,w,h])=>Math.abs(x-px)<w/2+10 && Math.abs(y-py)<h/2+10);
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,start:position,scale,pan,left:view.scrollLeft,top:view.scrollTop};
  if(e.pointerType!=='touch') view.setPointerCapture(e.pointerId);
};
view.onpointermove=e=>{
  if(fingers.has(e.pointerId)){
    fingers.set(e.pointerId,e);
    if(pinch){
      const p=measure();
      resize(pinch.zoom*p.distance/pinch.distance,{...pinch,...p});
      return;
    }
  }
  if(e.pointerId!==drag?.id) return;
  const dx=e.clientX-drag.x;
  if(drag.pan) view.scrollTo(drag.left-dx,drag.top+drag.y-e.clientY);
  else move(drag.start-dx*drag.scale/pitch,false);
};
view.onpointerup=view.onpointercancel=view.onlostpointercapture=e=>{
  if(fingers.delete(e.pointerId)){
    if(fingers.size>=2) startPinch();
    else pinch=null;
  }
  if(e.pointerId!==drag?.id) return;
  move(position);
  drag=null;
};
