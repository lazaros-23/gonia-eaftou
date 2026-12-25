// The light in the room follows the sun at the visitor's own hour.
// Sunrise and sunset are worked out from the date for Greece (40° north); nothing is asked of the visitor.
// To look at another hour, open the page with ?hour=21.5
{
const root=document.documentElement;
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
//            left wall  right wall  opening: top, middle, bottom     lamp or sky  strength  book  paper      window light, strength
const LOOK={
 night:    ['#17161b','#26242c', '#3a3741','#26242b','#17161b', '#b9c8ec',.16, .60,'#c9c2b8', '#a9bdf0',.13],
 dawn:     ['#aeabb0','#cec9ca', '#cfcacb','#aca6a9','#938c90', '#ffe0d2',.50, .90,'#efe9e2', '#ffd9c4',.45],
 day:      ['#cbc5bf','#e3dfd9', '#d9d4ce','#bab3ae','#978f8c', '#fffaf0',.69, 1,  '#f4f1ea', '#fffdf6',.62],
 gold:     ['#c8b8a4','#e5d6c1', '#ddcdb8','#c0ab95','#a08b7b', '#ffe6b8',.70, 1,  '#f6efe0', '#ffe9bd',.75],
 sunset:   ['#b59d8b','#d6bca4', '#d9bba0','#b89b88','#a28979', '#ffc798',.55, .95,'#f4e7d5', '#ffc08c',.60],
 evening:  ['#2a2320','#41372f', '#66523f','#40342b','#241d1a', '#ffc27d',.34, .80,'#e0d3bf', '#ffc27d',0],
};
function sunTimes(d){
 const jan=-new Date(d.getFullYear(),0,1).getTimezoneOffset(), jul=-new Date(d.getFullYear(),6,1).getTimezoneOffset();
 const summer=-d.getTimezoneOffset()>Math.min(jan,jul)?1:0, day=(d-new Date(d.getFullYear(),0,1))/864e5, rad=Math.PI/180;
 const tilt=-23.44*Math.cos(2*Math.PI*(day+11)/365)*rad, half=Math.acos(-Math.tan(40*rad)*Math.tan(tilt))/rad/15;
 return [12.4+summer-half,12.4+summer+half];
}
window.daylight=(hour,date=new Date())=>{
 const [rise,set]=sunTimes(date), h=hour??date.getHours()+date.getMinutes()/60;
 // Dark and light walls change over at once, like a lamp being lit, so the text is never lost on a middle grey.
 const keys=[[0,'night'],[rise-.5,'night'],[rise-.5,'dawn'],[rise+.4,'dawn'],[rise+2,'day'],[set-3,'day'],[set-1.3,'gold'],[set-.1,'sunset'],[set+.4,'sunset'],[set+.4,'evening'],[22.5,'evening'],[24,'night']];
 let i=keys.findIndex(k=>h<k[0]); if(i<1)i=keys.length-1;
 const [h0,a]=keys[i-1],[h1,b]=keys[i],t=Math.min(1,Math.max(0,(h-h0)/(h1-h0)));
 const look=LOOK[a].map((v,j)=>typeof v==='string'?hex(v).map((c,n)=>Math.round(c+(hex(LOOK[b][j])[n]-c)*t)):v+(LOOK[b][j]-v)*t);
 const [left,right,w1,w2,w3,glow,glowA,dim,paper,sun,sunA]=look, rgb=(c,o=1)=>`rgb(${c.join(' ')} / ${o.toFixed(3)})`;
 const dark=left[0]<100, f=Math.min(1,Math.max(0,(h-rise)/(set-rise))), low=Math.abs(f-.5)*2; // f: the sun's way across the sky; low: how near the horizon
 const moon=h<rise-.5?.55+h*.03:.35;
 const vars={left:rgb(left),right:rgb(right),w1:rgb(w1),w2:rgb(w2),w3:rgb(w3),glow:rgb(glow,glowA),glow0:rgb(glow,0),dim:dim.toFixed(3),paper:rgb(paper),
  ink:dark?'#f1ede6':'#141315', sun:rgb(sun,sunA),
  // the window's light crosses the wall against the sun, long when the sun is low
  sx:`${dark?moon*60-10:62-f*86}%`, sy:`${dark?6:26-low*20}%`, sh:`${dark?44:34+low*24}%`, sk:`${dark?-9:(f-.5)*-34+3}deg`,
  // and the book's shadow falls away from the light
  cx:`${dark?22:Math.round(46-f*78)}px`, cy:`${dark?16:Math.round(30-low*20)}px`};
 for(const k in vars)root.style.setProperty('--'+k,vars[k]);
 window.room={left,right,dark,hour:a}; dispatchEvent(new Event('daylight'));
};
const asked=parseFloat(new URLSearchParams(location.search).get('hour')), hour=asked>=0&&asked<=24?asked:undefined;
daylight(hour);
if(hour===undefined){setInterval(()=>daylight(),60000);document.addEventListener('visibilitychange',()=>document.hidden||daylight())}
}
