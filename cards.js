// Draws a poem as images to share. A long poem continues on as many images as it needs.
// Used by the share window in index.html and by tools/make_share.py (the preview image of each link).
window.CARDS=(()=>{
const LIGHTS={
 paper:   {name:'Χαρτί',        ink:'#1a1718', walls:['#f4f1ea','#f4f1ea']},
 lamp:    {name:'Λάμπα',        ink:'#f8ecd9', walls:['#2a2019','#3b2d23'], glow:[.78,.12,'168,113,63',.45]},
 sunset:  {name:'Ηλιοβασίλεμα', ink:'#2a1712', walls:['#e2b48d','#eec6a2'], glow:[.2,.25,'255,217,168',.95]},
 night:   {name:'Νύχτα',        ink:'#eceaf2', walls:['#1b1e2e','#262a3e'], glow:[.8,.1,'100,115,168',.45]},
 portrait:{name:'Πορτρέτο',     ink:'#f1ede6', walls:['#000','#000'], photo:true},
};
// width, height, side margin, top and bottom of the text, bottom of the signature; where the verse and the photo start on a portrait
const SIZES={
 post: {w:1080,h:1350,x:96,top:100,end:1075,foot:1262,verse:700,photo:0},
 story:{w:1080,h:1920,x:96,top:280,end:1440,foot:1620,verse:940,photo:200},
 link: {w:1200,h:630, x:84,top:44, end:472, foot:582},
};
const LINE=1.42, GAP=.72;
const body=(z,up)=>`${up?'':'italic '}500 ${z}px "EB Garamond",Georgia,serif`, head=z=>`400 ${z}px "GFS Didot",Didot,serif`;
const pen=document.createElement('canvas').getContext('2d');
const wide=(t,f)=>{pen.font=f;return pen.measureText(t).width};

// A verse becomes rows of words; a word is a list of [text, upright], because _these words_ stand upright.
function rows(line,z,width,font){
 const words=[[]]; line.replace(/’ /g,'’\u00a0').split('_').forEach((part,i)=>part.split(/( )/).forEach(t=>t===' '?words.push([]):t&&words.at(-1).push([t,i%2===1])));
 const f=up=>font||body(z,up), space=wide(' ',f()), size=w=>w.reduce((s,[t,up])=>s+wide(t,f(up)),0);
 const out=[[]]; let x=0;
 for(const w of words.filter(w=>w.length)){
  const s=size(w); if(out.at(-1).length&&x+s>width){out.push([]);x=font?0:z}
  out.at(-1).push(w); x+=s+space;
 }
 const a=out.at(-2), b=out.at(-1); if(a&&b.length===1&&a.length>3)b.unshift(a.pop()); // no word is left alone
 return out;
}
const known=new Map(); // each verse is measured once per type size
const verseRows=(l,z,width)=>{const k=z+'|'+width+'|'+l;if(!known.has(k))known.set(k,rows(l,z,width));return known.get(k)};
const poemRows=(lines,z,width)=>lines.map(l=>l.trim()?verseRows(l,z,width):null);
const tall=(r,z)=>r.reduce((s,x)=>s+(x?x.length*LINE:GAP)*z,0);
const titleTall=(p,z,width)=>rows(p.title,z,width,head(z*1.14)).length*z*1.3+z*.62;

function slides(p,size,light){
 const S=SIZES[size], width=S.w-2*S.x, photo=LIGHTS[light].photo&&size!=='link', all=p.text.split('\n').map(l=>l.trimEnd());
 const room=(first,z)=>first&&photo?S.end-S.verse:S.end-S.top-(first?titleTall(p,z,width):0);
 const least=(a,z)=>a.reduce((s,l)=>s+(l.trim()?LINE:GAP)*z,0); // its height if no verse breaks
 const fits=(a,first,z)=>least(a,z)<=room(first,z)&&tall(poemRows(a,z,width),z)<=room(first,z);
 // A short poem goes on one image, in the largest type that keeps its verses whole.
 for(let z=66;z>=(all.length<5?44:50);z-=2)if(fits(all,true,z)&&poemRows(all,z,width).every(r=>!r||r.length===1))return[{lines:all,z,first:true}];
 for(let z=62;z>=54;z-=2)if(fits(all,true,z))return[{lines:all,z,first:true}];
 const z=photo||size==='link'?54:58, out=[]; let rest=all;
 while(rest.length){
  const first=!out.length; let n=rest.length; while(n>1&&!fits(rest.slice(0,n),first,z))n--;
  if(n<rest.length){
   const gap=rest.slice(0,n+1).findLastIndex(l=>!l); // turn between stanzas if one ends in time
   if(gap>0)n=gap; else if(n>3&&!rest[n+1])n--;       // and never leave a single verse alone
  }
  out.push({lines:rest.slice(0,n),z,first}); rest=rest.slice(n); while(rest.length&&!rest[0])rest=rest.slice(1);
 }
 return out;
}

let grain;
function noise(c,w,h){
 if(!grain){grain=document.createElement('canvas');grain.width=grain.height=160;const g=grain.getContext('2d'),d=g.createImageData(160,160);
  for(let i=0;i<d.data.length;i+=4){d.data[i]=d.data[i+1]=d.data[i+2]=Math.random()<.5?0:255;d.data[i+3]=Math.random()*9}g.putImageData(d,0,0)}
 c.fillStyle=c.createPattern(grain,'repeat'); c.fillRect(0,0,w,h);
}
function paint(canvas,p,slide,size,light,photo){
 const S=SIZES[size], L=LIGHTS[light], {w,h,x}=S, c=canvas.getContext('2d'), {z,first}=slide, width=w-2*x;
 canvas.width=w; canvas.height=h;
 const fade=(g,...stops)=>{stops.forEach(([o,k])=>g.addColorStop(o,k));return g}, fill=(s,...r)=>{c.fillStyle=s;c.fillRect(...(r.length?r:[0,0,w,h]))};
 fill(L.walls[0]); fill(L.walls[1],w/2,0,w/2,h);
 if(light==='paper')fill(fade(c.createLinearGradient(0,0,w*.16,0),[0,'rgba(26,20,24,.26)'],[.3,'rgba(26,20,24,.08)'],[1,'rgba(26,20,24,0)']));
 if(L.glow){const [gx,gy,rgb,a]=L.glow;fill(fade(c.createRadialGradient(gx*w,gy*h,0,gx*w,gy*h,h*.72),[0,`rgba(${rgb},${a})`],[1,`rgba(${rgb},0)`]))}
 const face=L.photo&&first&&photo;
 if(face){
  const s=Math.max(w/photo.naturalWidth,1350/photo.naturalHeight), pw=photo.naturalWidth*s;
  c.drawImage(photo,(w-pw)/2,S.photo,pw,photo.naturalHeight*s);
  const top=S.photo+540; fill(fade(c.createLinearGradient(0,top,0,top+290),[0,'rgba(0,0,0,0)'],[.55,'rgba(0,0,0,.82)'],[1,'#000']),0,top,w,h-top);
  if(S.photo)fill(fade(c.createLinearGradient(0,S.photo,0,S.photo+120),[0,'#000'],[1,'rgba(0,0,0,0)']),0,S.photo-2,w,124);
 }
 noise(c,w,h);
 c.fillStyle=L.ink; c.textBaseline='alphabetic';
 const row=(r,at,y,f,space)=>{for(const word of r){for(const [t,up] of word){c.font=f(up);c.fillText(t,at,y);at+=c.measureText(t).width}at+=space}};
 const verse=poemRows(slide.lines,z,width), big=first&&!face, high=tall(verse,z)+(big?titleTall(p,z,width):0);
 let y=face?S.end-high:S.top+(S.end-S.top-high)/2;
 if(big){const f=head(z*1.14);for(const r of rows(p.title,z,width,f)){row(r,x,y+z*1.05,()=>f,wide(' ',f));y+=z*1.3}y+=z*.62}
 const space=wide(' ',body(z));
 for(const v of verse){if(!v){y+=z*GAP;continue}v.forEach((r,i)=>{row(r,x+(i?z:0),y+z*1.02,up=>body(z,up),space);y+=z*LINE})}
 // Signature
 const s=size==='link'?28:33, plain=`400 ${s}px "EB Garamond",Georgia,serif`, slant='italic '+plain; let fy=S.foot;
 c.font=plain; c.globalAlpha=.86; c.fillText('gonia.aipaschalidis.com/'+p.slug,x,fy); fy-=s*1.36; c.globalAlpha=1;
 c.fillText('Α.Ι. Πασχαλίδης, ',x,fy); const a=c.measureText('Α.Ι. Πασχαλίδης, ').width; c.font=slant; c.fillText('Γωνιά εαυτού',x+a,fy); fy-=s*1.4;
 if(!big){c.font=`400 ${s*1.08}px "GFS Didot",Didot,serif`;c.fillText(p.title,x,fy)}
}
const ready=p=>Promise.all([body(58),body(58,true),'400 33px "EB Garamond"','italic 400 33px "EB Garamond"',head(66)].map(f=>document.fonts.load(f,p.title+p.text+'Α.Ι. Πασχαλίδης gonia').catch(()=>{}))).then(()=>{if(!ready.done){ready.done=1;known.clear()}});
return{LIGHTS,SIZES,slides,paint,ready};
})();
