// ASCII crimson eye
(()=>{
const W=720,H=760,CW=8,CH=14,COLS=W/CW,ROWS=Math.floor(H/CH),CHARS=" .:-=+*#%@";
const main=document.getElementById("eye"),out=main.getContext("2d");
const make=(w,h)=>{const c=document.createElement("canvas");c.width=w;c.height=h;return c};
const buf=make(W,H),g=buf.getContext("2d"),small=make(W/6,Math.round(H/6)),sg=small.getContext("2d");
const still=matchMedia("(prefers-reduced-motion:reduce)").matches;

// glyph atlas: 10 characters x 8 shades x 2 palettes (pale skin / blood iris)
const atlas=make(CHARS.length*CW,16*CH),a=atlas.getContext("2d");
a.font="bold 12px monospace";a.textBaseline="top";
for(let pal=0;pal<2;pal++)for(let s=0;s<8;s++){const v=(s+1)/8;
 a.fillStyle=pal?`rgb(${110+145*Math.pow(v,.6)},${190*v**4},${15+80*v**4})`:`rgb(${75+180*v},${20+200*v*v},${28+185*v*v})`;
 [...CHARS].forEach((c,i)=>a.fillText(c,i*CW+.5,(pal*8+s)*CH+1))}

const rand=(()=>{let s=11;return()=>(s=(s*16807)%2147483647)/2147483647})();
const noise=Float32Array.from({length:COLS*ROWS},rand);
const embers=Array.from({length:240},()=>[rand()*6.283,rand(),1+Math.floor(rand()*3)]);
const bump=(p,c,w)=>Math.exp(-(((p-c)/w)**2));
let look={x:0,y:0},aim=null,aimUntil=0,sparks=[],boost=0;

function put(col,row,v,pal){if(v<.05||col<0||col>=COLS||row<0||row>=ROWS)return;
 v=Math.min(1,v);g.drawImage(atlas,Math.round(v*9)*CW,(pal*8+Math.min(7,v*8|0))*CH,CW,CH,col*CW,row*CH,CW,CH)}

function draw(t){
 const p=(t/8)%1,q=(p%.25)/.25,beat=Math.max(bump(p%.25,.05,.025),boost);
 const open=1-.97*Math.min(1,bump(p,.46,.025)+bump(p,.93,.025));
 const auto={x:75*(bump(p,.68,.09)-bump(p,.22,.09)),y:0},to=aim&&t<aimUntil?aim:auto;
 look.x+=(to.x-look.x)*.18;look.y+=(to.y-look.y)*.18;
 const cx=W/2,cy=H*.5,pupil=54+24*beat;
 g.fillStyle="#050001";g.fillRect(0,0,W,H);
 for(let col=0;col<COLS;col++){
  const x=col*CW+4,u=(x-cx)/320,lid=Math.max(0,1-u*u);
  const top=cy-215*lid*open+25*(1-open)*lid,bot=cy+165*lid*open+25*(1-open)*lid;
  const head=((p*(1+col%3)+noise[col])%1)*ROWS;
  for(let row=0;row<ROWS;row++){
   const y=row*CH+7,n=noise[row*COLS+col],inside=Math.abs(u)<1&&y>top&&y<bot;
   let v=0,pal=0;
   if(inside){
    const ix=x-cx-look.x,iy=y-cy-look.y,r=Math.hypot(ix,iy),th=Math.atan2(iy,ix);
    v=.75-.5*u*u+.08*n;
    if(r<142){pal=1;v=r>128?.28:.56+.24*Math.sin(th*23+4*Math.sin(r/17))+.14*Math.sin(th*41-r/9+t*2.4);
     if(r<pupil)v=0}
    else for(const side of[-1,1])for(const h of[-70,-15,45]){ // veins
     const d=1-side*u;if(d>0&&d<.55+.12*beat&&Math.abs(y-cy-h*d*1.6-14*Math.sin(d*13+h))<7){v=.55;pal=1}}
    if(Math.hypot(ix+45,iy+50)<24){v=1;pal=0}
   }
   if(Math.abs(u)<1){ // lids and crease
    if(Math.abs(y-top)<9){v=.95;pal=0}else if(Math.abs(y-bot)<9){v=.6;pal=0}
    else if(Math.abs(y-top+55*lid+12)<8){v=.38;pal=1}}
   if(v<.05){
    const ring=Math.abs(Math.hypot(x-cx,(y-cy)*1.3)-(330+500*q))<14&&n>.4;
    if(ring){v=.55*(1-q);pal=1}
    else if(col%3===0){const tail=(head-row+ROWS)%ROWS;v=.45*Math.max(0,1-tail/14);pal=1}}
   put(col,row,v,pal);
  }
 }
 for(let k=-8;k<=8;k++){ // lashes
  const s=k*.11,l=1-s*s,x0=cx+320*s,y0=cy-215*l*open+25*(1-open)*l,dir=open>.3?1:-1;
  for(let h=8;h<55+30*l;h+=CH)put((x0+s*h*.8+s*h*h/160)/CW|0,(y0-dir*h)/CH|0,.75,0)}
 for(const[ang,off,k]of embers){const life=((t/8)*k+off)%1,d=300+330*life,th=ang+1.4*life;
  put((cx+d*Math.cos(th))/CW|0,(cy+d*1.2*Math.sin(th))/CH|0,1-life,life<.4?0:1)}
 sparks=sparks.filter(s=>(s.life-=.035)>0);
 for(const s of sparks){s.x+=s.vx;s.y+=s.vy;s.vy+=.35;put(s.x/CW|0,s.y/CH|0,s.life,s.pal)}

 // post effects: heartbeat zoom, bloom, glitch, flash, scanlines
 const z=still?0:.035*beat;
 out.globalCompositeOperation="source-over";
 out.drawImage(buf,-W*z,-H*z,W*(1+2*z),H*(1+2*z));
 sg.drawImage(main,0,0,small.width,small.height);
 out.globalCompositeOperation="lighter";out.globalAlpha=.55+.35*beat;
 out.drawImage(small,0,0,W,H);
 out.globalAlpha=1;
 const glitch=still?0:Math.max(bump(p,.34,.018),bump(p,.8,.018),boost*.7);
 if(glitch>.1)for(let i=0;i<14;i++){const y=Math.random()*(H-60),h=6+Math.random()*50,dx=(Math.random()-.5)*150*glitch;
  out.drawImage(main,0,y,W,h,dx,y,W,h)}
 out.globalCompositeOperation="source-over";
 const flash=still?0:Math.max(.6*bump(p,.475,.012),.45*boost*boost);
 out.fillStyle=`rgba(255,15,30,${flash})`;out.fillRect(0,0,W,H);
 out.fillStyle="rgba(0,0,0,.28)";for(let y=0;y<H;y+=4)out.fillRect(0,y,W,1);
 boost*=.9;
 for(const c of document.querySelectorAll(".eyecopy"))if(c.offsetParent!==null||c.getClientRects().length)c.getContext("2d").drawImage(main,0,200,W,360,0,0,c.width,c.height);
}

// burst of sparks, used when a task is ticked
function burst(n=90){boost=1;for(let i=0;i<n;i++){const th=Math.random()*6.283,s=6+Math.random()*18;
 sparks.push({x:W/2,y:H/2,vx:Math.cos(th)*s,vy:Math.sin(th)*s,life:1,pal:Math.random()<.3?0:1})}}
function follow(e){const r=main.getBoundingClientRect(),c=(v,m)=>Math.max(-m,Math.min(m,v));
 aim={x:c((e.clientX-r.left-r.width/2)*.5,90),y:c((e.clientY-r.top-r.height/2)*.2,35)};aimUntil=performance.now()/1000+2}
addEventListener("pointermove",follow,{passive:true});
addEventListener("pointerdown",follow,{passive:true});
main.addEventListener("click",()=>burst(60));

// every tick: sparks, shockwave on the card, phone vibration
document.addEventListener("change",e=>{const b=e.target;if(!b.matches(".task input")||!b.checked)return;
 burst();navigator.vibrate?.(30);
 const r=b.getBoundingClientRect();
 for(let i=0;i<22;i++){const s=document.createElement("i");s.className="spark";s.textContent="@#%*+"[i%5];
  s.style.left=r.left+r.width/2+"px";s.style.top=r.top+r.height/2+"px";
  s.style.setProperty("--x",Math.cos(i/22*6.283)*(50+Math.random()*60)+"px");
  s.style.setProperty("--y",Math.sin(i/22*6.283)*(50+Math.random()*60)+"px");
  document.body.append(s);setTimeout(()=>s.remove(),800)}});

// live code panel
const lines=draw.toString().split("\n"),code=document.getElementById("livecode");
let ln=0;setInterval(()=>{code.textContent=Array.from({length:7},(_,i)=>{const k=(ln+i)%lines.length;return String(k+1).padStart(3," ")+"  "+lines[k]}).join("\n");ln++},450);

let last=0;
(function loop(ms){requestAnimationFrame(loop);if(ms-last<(still?500:33))return;last=ms;
 const hidden=main.getBoundingClientRect().bottom<0&&document.getElementById("boot").hidden&&document.getElementById("focus").hidden;
 if(!hidden){draw(ms/1000);document.getElementById("hud").textContent="t "+(ms/1000).toFixed(1)+"s  ·  "+(COLS*ROWS)+" glyphs"}})(0);
})();
