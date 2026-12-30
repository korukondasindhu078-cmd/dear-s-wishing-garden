const $=id=>document.getElementById(id);
const names={me:CONFIG.me,siddu:CONFIG.them,ours:"Together"};
const colors={me:"#ffb45c",siddu:"#a9d8ff",ours:"#ff8fab"};
const base=CONFIG.url.trim().replace(/\/(rest\/v1)?\/?$/,"");
let phrase=decodeURIComponent(location.hash.slice(1)),who="me",wishes=[],busy=false,pending=null,entered=false;
try{phrase=phrase||localStorage.getItem("gardenPhrase")||""}catch(e){}
const born={},say=t=>$("status").textContent=t;
async function api(path,body){
  const r=await fetch(base+"/rest/v1/"+path,{method:body?"POST":"GET",cache:"no-store",
    headers:{apikey:CONFIG.key.trim(),"x-garden":phrase,"Content-Type":"application/json",...(body&&{Prefer:"return=minimal"})},
    body:body&&JSON.stringify(body)});
  if(!r.ok){const e=new Error((await r.json().catch(()=>({}))).message||r.status);e.status=r.status;throw e}
  return body?null:r.json();
}
async function load(){
  if(busy||!entered||document.hidden)return;busy=true;
  try{const rows=[];for(;;){const page=await api(`wishes?select=*&order=created_at,id&limit=500&offset=${rows.length}`);rows.push(...page);if(page.length<500)break}
    wishes=rows;say(rows.length?`Connected · ${rows.length} wish${rows.length>1?"es":""} in our garden`:"Connected · the garden is waiting for its first wish");
  }catch(e){say("Can’t reach the garden: "+e.message)}
  busy=false;
}
async function enter(){
  if(!base||!CONFIG.key){say("Not set up yet: add the URL and key to config.js");return}
  if(!/^[A-Za-z0-9-]{16,}$/.test(phrase)){$("gate").hidden=false;say("Enter our secret phrase");return}
  try{const r=await fetch(base+"/rest/v1/rpc/garden_ok",{method:"POST",headers:{apikey:CONFIG.key.trim(),"x-garden":phrase,"Content-Type":"application/json"},body:"{}"});
    if(!r.ok)throw new Error(r.status);
    if(await r.json()!==true){$("gate").hidden=false;say("That phrase doesn’t open this garden");return}
  }catch(e){say("Can’t connect: "+e.message);$("gate").hidden=false;return}
  try{localStorage.setItem("gardenPhrase",phrase)}catch(e){}
  history.replaceState(null,"",location.pathname+"#"+phrase);
  entered=true;$("gate").hidden=true;$("compose").hidden=false;load();
}
$("gate").onsubmit=e=>{e.preventDefault();phrase=$("phrase").value.trim();enter()};
document.querySelectorAll("#who button").forEach(b=>{const w=b.dataset.w;b.textContent=names[w];
  b.onclick=()=>{who=w;document.querySelectorAll("#who button").forEach(x=>x.setAttribute("aria-pressed",x===b))}});
$("release").onclick=async()=>{
  const message=$("wish").value.trim();if(!message)return;
  // Reusing the id on a retry means one wish can never be saved twice.
  if(!pending||pending.message!==message||pending.author!==who)pending={id:uuid(),author:who,message};
  $("release").disabled=true;say("Releasing…");
  try{await api("wishes",pending).catch(e=>{if(e.status!==409)throw e});
    born[pending.id]=performance.now();wishes.push({...pending,created_at:new Date().toISOString()});
    pending=null;$("wish").value="";say("Your lantern is in the garden");
  }catch(e){say("Not saved, your words are still here: "+e.message)}
  $("release").disabled=false;
};
function uuid(){return"10000000-1000-4000-8000-100000000000".replace(/[018]/g,c=>(c^crypto.getRandomValues(new Uint8Array(1))[0]&15>>c/4).toString(16))}
function card(w){const a=document.createElement("article"),s=document.createElement("small");a.className=w.author;a.textContent=w.message;
  s.textContent=names[w.author]+" · "+new Date(w.created_at).toLocaleDateString(undefined,{day:"numeric",month:"short",year:"numeric"});a.append(s);return a}
function open(list){$("content").replaceChildren(...list.map(card));$("box").showModal()}
$("all").onclick=()=>wishes.length?open([...wishes].reverse()):say("No wishes yet");

const cv=$("sky"),x=cv.getContext("2d");let W,H,D;
function size(){D=Math.min(devicePixelRatio,2);W=innerWidth;H=innerHeight;cv.width=W*D;cv.height=H*D;x.setTransform(D,0,0,D,0,0)}
size();addEventListener("resize",size);
const seed=s=>[...s].reduce((a,c)=>(a*31+c.charCodeAt(0))%9973,7)/9973;
const flies=Array.from({length:30},()=>[Math.random(),.45+Math.random()*.45,Math.random()*6]);
function pos(w,t){const a=seed(w.id),b=seed(w.id+"y");return[W*(.1+.8*a)+Math.sin(t/2+a*9)*14,H*(.17+.34*b)+Math.sin(t+b*9)*8]}
const shown=()=>wishes.slice(-40); // the sky holds the newest 40; "All wishes" holds every one
function lantern(px,py,c,s){x.shadowColor=x.fillStyle=c;x.shadowBlur=28;x.beginPath();x.moveTo(px-9*s,py-13*s);x.lineTo(px+9*s,py-13*s);x.lineTo(px+7*s,py+12*s);x.lineTo(px-7*s,py+12*s);x.fill();x.shadowBlur=0;x.fillStyle="#fff8d8";x.fillRect(px-3*s,py+5*s,6*s,6*s)}
function draw(ms){
  requestAnimationFrame(draw);const t=ms/1000,water=H*.6;
  const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,"#06101f");g.addColorStop(.59,"#0d3029");g.addColorStop(.6,"#15423e");g.addColorStop(1,"#030d0c");x.fillStyle=g;x.fillRect(0,0,W,H);
  x.fillStyle="#041510";for(let i=0;i<=W;i+=38){x.beginPath();x.arc(i,water,14+seed("bush"+i)*24,Math.PI,0);x.fill()}
  flies.forEach(([a,b,p])=>{x.globalAlpha=.25+.7*Math.abs(Math.sin(t+p));x.fillStyle="#e6ff9a";x.beginPath();x.arc(a*W+Math.sin(t/3+p)*25,b*H+Math.cos(t/4+p)*15,1.7,0,7);x.fill()});x.globalAlpha=1;
  shown().forEach(w=>{let[px,py]=pos(w,t);if(born[w.id])py=water+(py-water)*Math.min(1,(ms-born[w.id])/4500);
    lantern(px,py,colors[w.author],1);x.globalAlpha=.2;x.fillStyle=colors[w.author];x.fillRect(px-8+Math.sin(t*2+px)*2,water+(water-py)*.3,16,3);x.globalAlpha=1});
}
requestAnimationFrame(draw);
cv.onclick=e=>{const t=performance.now()/1000,w=shown().reverse().find(w=>{const[a,b]=pos(w,t);return Math.hypot(a-e.clientX,b-e.clientY)<30});if(w)open([w])};
addEventListener("hashchange",()=>location.reload());
document.addEventListener("visibilitychange",load);setInterval(load,6000);enter();
