const $=id=>document.getElementById(id);
const names={me:CONFIG.me,siddu:CONFIG.them,ours:"Together"};
const base=CONFIG.url.trim().replace(/\/(rest\/v1)?\/?$/,"");
let phrase=decodeURIComponent(location.hash.slice(1)),who="me",wishes=[],busy=false,pending=null,entered=false;
try{phrase=phrase||localStorage.getItem("gardenPhrase")||""}catch(e){}
const say=t=>$("status").textContent=t;
async function api(path,body){
  const stop=new AbortController(),timer=setTimeout(()=>stop.abort(),15000);
  try{
  const r=await fetch(base+"/rest/v1/"+path,{signal:stop.signal,method:body?"POST":"GET",cache:"no-store",
    headers:{apikey:CONFIG.key.trim(),"x-garden":phrase,"Content-Type":"application/json",...(body&&{Prefer:"return=minimal"})},
    body:body&&JSON.stringify(body)});
  if(!r.ok){const e=new Error((await r.json().catch(()=>({}))).message||r.status);e.status=r.status;throw e}
  return body?null:await r.json();
  }finally{clearTimeout(timer)}
}
async function load(){
  if(busy||!entered||document.hidden)return;busy=true;
  try{const rows=[];for(;;){const page=await api(`wishes?select=*&order=created_at,id&limit=500&offset=${rows.length}`);rows.push(...page);if(page.length<500)break}
    wishes=rows;sync();say(rows.length?`Connected · ${rows.length} wish${rows.length>1?"es":""} in our garden`:"Connected · the garden is waiting for its first wish");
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
    const w={...pending,created_at:new Date().toISOString()};if(!wishes.some(o=>o.id===w.id))wishes.push(w);welcome(w);
    pending=null;$("wish").value="";sheet(false);say("Your lantern is in the garden");
  }catch(e){say("Not saved, your words are still here: "+e.message)}
  $("release").disabled=false;
};
function uuid(){return"10000000-1000-4000-8000-100000000000".replace(/[018]/g,c=>(c^crypto.getRandomValues(new Uint8Array(1))[0]&15>>c/4).toString(16))}
function card(w){const a=document.createElement("article"),s=document.createElement("small");a.className=w.author;a.textContent=w.message;
  s.textContent=names[w.author]+" · "+new Date(w.created_at).toLocaleDateString(undefined,{day:"numeric",month:"short",year:"numeric"});a.append(s);return a}
function open(list){$("content").replaceChildren(...list.map(card));$("box").showModal()}
$("all").onclick=()=>wishes.length?open([...wishes].reverse()):say("No wishes yet");

// The sky: up to three lanes of three lanterns. Lanterns in a lane share one speed, so they never collide.
// With more wishes than places, each lantern that leaves the sky returns carrying the next waiting wish.
const slots=[],seed=s=>[...s].reduce((a,c)=>(a*31+c.charCodeAt(0))%9973,7)/9973;
let turn=0;
const onScreen=id=>slots.some(s=>s.wish.id===id);
function nextWish(){for(let i=0;i<wishes.length;i++){const w=wishes[turn++%wishes.length];if(!onScreen(w.id))return w}}
function dress(slot,w){
  slot.wish=w;const a=seed(w.id),b=seed(w.id+"size"),btn=slot.el.firstChild;
  btn.className="lantern "+w.author;btn.setAttribute("aria-label","Open a wish from "+names[w.author]);
  btn.style.setProperty("--w",Math.round(Math.min(innerWidth,480)*(.13+.09*b))+"px");
  btn.style.setProperty("--sway",(4+a*4).toFixed(1)+"s");
}
function add(w){
  const n=slots.length,lane=n%3,row=Math.floor(n/3),dur=[58,68,63][lane];
  const at=[[.5,.3,.14],[.18,.02,.82],[.82,.66,.48]][row][lane]; // where on its climb it starts
  const el=document.createElement("div"),btn=document.createElement("button"),img=new Image();
  el.className="lane";img.src="lantern.png";img.alt="";btn.type="button";btn.append(img);el.append(btn);
  el.style.left=`calc(${[17,50,83][lane]}% - ${Math.min(innerWidth,480)*.085}px)`;
  el.style.setProperty("--dur",dur+"s");el.style.setProperty("--delay",-(at*dur).toFixed(1)+"s");
  el.style.setProperty("--rest",-(18+at*62)+"vh"); // still position when motion is reduced
  const slot={el};slots.push(slot);dress(slot,w);
  el.addEventListener("animationiteration",e=>{if(e.target!==el)return;el.classList.remove("enter");const w=nextWish();if(w)dress(slot,w)});
  btn.onclick=()=>{el.classList.add("near");setTimeout(()=>open([slot.wish],el),350)};
  $("sky").append(el);return slot;
}
function sync(){for(const w of wishes){if(slots.length>=9)break;if(!onScreen(w.id))add(w)}}
// A new wish rises from just above the garden.
function welcome(w){
  let slot=slots.find(s=>s.wish.id===w.id);
  if(!slot&&slots.length<9)slot=add(w);
  if(!slot){slot=slots.reduce((a,b)=>a.el.getBoundingClientRect().top<b.el.getBoundingClientRect().top?a:b)}
  dress(slot,w);const el=slot.el;el.classList.remove("enter");el.style.animation="none";void el.offsetWidth;
  el.style.animation="";el.style.setProperty("--delay","-3s");el.classList.add("enter");
}
function sheet(on){$("sheet").hidden=!on;$("make").setAttribute("aria-expanded",on);$("make").textContent=on?"Not now":"Make a wish"}
$("make").onclick=()=>sheet($("sheet").hidden);
$("box").addEventListener("close",()=>document.querySelectorAll(".lane.near").forEach(e=>e.classList.remove("near")));
addEventListener("hashchange",()=>location.reload());
document.addEventListener("visibilitychange",load);setInterval(load,6000);enter();
