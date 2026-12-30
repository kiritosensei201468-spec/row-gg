(()=>{
const C = window.ROW_CONFIG || {};

const sb = window.supabase && C.key && !C.key.includes("PASTE_")
  ? window.supabase.createClient(C.url, C.key, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    })
  : null;
const app=document.querySelector("#app"),nav=document.querySelector("#auth-nav"),toastEl=document.querySelector("#toast");
let user=null,profile=null,channel=null,chatStarted=false,productRatings={},revealObserver=null,currentCatalogBase="/products",rcBalance=null,passwordRecoveryMode=new URLSearchParams(location.hash.slice(1)).get("type")==="recovery";
window.ROW_APP={sb,getUser:()=>user};

// Product images are independent. Add files under /images and set these paths per product:
// cardImage = image on /products, logoImage = small APPLICATION icon, detailImage = product detail-page image.
// If a field is omitted, the existing image property remains the fallback.
const products = [
  { slug:"Madium", name:"Madium", desc:`Madium Executor is a Roblox Lua executor built for users who want reliable script execution, strong anti-detection tools, and high compatibility.
Designed for Roblox Web users, Madium Executor delivers fast injection, HWID seed randomizer, emulator support, 99% UNC and 100% SUNC compatibility, along with frequent updates. Its clean interface makes script execution simple while giving experienced users the advanced tools they expect.`, image:"images/app1.png", url:"https://create.roblox.com/" },
  { slug:"Real", name:"Real", desc:`Fast and affordable Roblox Lua executor with multi-inject, 100% SUNC support, and high script compatibility.
Real Executor is a Roblox Lua executor built for users who want fast, reliable script execution at the lowest price.
Designed for Roblox Web users, Real Executor offers lightning-fast injection, full SUNC compatibility, multi-instance support, and a clean modern interface. It runs virtually any script while staying extremely affordable with weekly and monthly options.`, image:"images/blender.svg", url:"https://www.blender.org/download/" },
  { slug:"Codex", name:"Codex", desc:`Codex Executor is a free, keyless Roblox scripting tool designed to deliver a fast and seamless script execution experience on both Windows and Android. With high script compatibility, a built-in script hub, and an intuitive LuaU editor, Codex makes it easy to find, manage, and run custom scripts without annoying key systems.
Codex is regularly updated to stay compatible with Roblox patches and focuses on speed, accessibility, and a smooth user interface.`, image:"images/obs-studio.svg", url:"https://obsproject.com/download" },
  { slug:"Delta", name:"Delta", desc:`Delta Executor is a Roblox scripting tool designed to provide a smooth and reliable script execution experience. With fast execution, broad script compatibility, and a simple interface, Delta makes it easy to manage and execute scripts.
Delta is regularly updated to maintain compatibility with Roblox and provides features focused on performance, accessibility, and ease of use.`, image:"images/vscode.svg", url:"https://code.visualstudio.com/download" },
  { slug:"Xeno", name:"Xeno", desc:`Xeno Executor is a free, keyless Roblox scripting tool for Windows PC designed to provide a fast and lightweight script execution experience. With multi-instance support, solid UNC compatibility, and a clean built-in editor, Xeno makes it easy to attach and run custom Lua scripts across multiple clients without key systems.
Xeno is regularly updated to keep pace with Roblox patches and focuses on speed, stability, and straightforward usability.`, image:"images/github-desktop.svg", url:"https://desktop.github.com/" },
  { slug:"JJsploit", name:"JJspolite", desc:`JJSploit is a free, keyless Roblox scripting tool designed to provide an accessible, beginner-friendly script execution experience. With built-in gameplay commands, Lua script execution, and a straightforward interface, JJSploit makes it easy to jump in and run scripts without dealing with complicated setups or key systems.
JJSploit is regularly updated to maintain compatibility with Roblox patches and focuses on simplicity, reliability, and ease of use.`, image:"images/krita.svg", url:"https://krita.org/en/download/" },
  { slug:"Fluxus", name:"Fluxus", desc:`Fluxus is a popular Roblox script executor used by players to run scripts in Roblox games it is developed by Fluxus Team. Script executors like Fluxus allow users to execute Lua scripts in Roblox games, enabling them to perform various actions within the game, such as automating tasks, modifying gameplay elements, or accessing features not intended by the game’s creators.`, image:"images/gimp.svg", url:"https://www.gimp.org/downloads/" },
  { slug:"Argon", name:"Argon", desc:`Argon Executor is a Windows Roblox scripting tool designed to provide fast injection speeds and stable Lua script execution. With lightweight performance, broad script compatibility, and a clean interface, Argon makes it easy to attach and run custom scripts with minimal lag.
Argon is regularly updated to stay compatible with the latest Roblox patches and focuses on speed, stability, and straightforward usability.`, image:"images/audacity.svg", url:"https://www.audacityteam.org/download/" },
  { slug:"app9", name:"PRODUCT 9 NAME", desc:"PRODUCT 9 DESCRIPTION", image:"images/app-placeholder.svg", url:"#"},
  { slug:"app10", name:"PRODUCT 10 NAME", desc:"PRODUCT 10 DESCRIPTION", image:"images/app-placeholder.svg", url:"#"},
  { slug:"app11", name:"PRODUCT 11 NAME", desc:"PRODUCT 11 DESCRIPTION", image:"images/app-placeholder.svg", url:"#"},
  { slug:"app12", name:"PRODUCT 12 NAME", desc:"PRODUCT 12 DESCRIPTION", image:"images/app-placeholder.svg", url:"#"},
  { slug:"app13", name:"PRODUCT 13 NAME", desc:"PRODUCT 13 DESCRIPTION", image:"images/app-placeholder.svg", url:"#"},
  { slug:"roclips", name:"ROCLIPS", desc:"ROCLIPS is a Windows screen-capture companion for recording clips and taking screenshots. Connect it to ROW.GG to sync eligible app activity and earn RC through quests.", image:"images/app13.png", url:"https://github.com/kiritosensei201468-spec/row-gg/tree/main/ROCLIPS"}
].map(p => withIndependentProductImages(p, "products"));;

const robloxProducts = Array.from({length:13},(_,i)=>({slug:`app${i+1}`,name:`app${i+1}`,desc:"Roblox application details coming soon.",image:"images/app-placeholder.svg",url:"#"})).map(p=>withIndependentProductImages(p,"roblox"));

// Give every product its own optional image files. Upload only the images you want to replace
// into images/products/ using these names: <slug>-card.png, <slug>-details.png, <slug>-logo.png.
// If a file is not uploaded yet, the current product image is used automatically.
function withIndependentProductImages(p,group="products"){
 const key=group==="roblox" ? `roblox-${String(p.slug).toLowerCase()}` : String(p.slug).toLowerCase();
 return {
  ...p,
  cardImage:`images/products/${key}-card.png`,
  detailImage:`images/products/${key}-details.png`,
  logoImage:`images/products/${key}-logo.png`
 };
}

// Apps in this set can be downloaded without connecting Roblox.
// Keep it empty to require Roblox linking for every product.
// Example: new Set(["app1", "blender"])
const PUBLIC_DOWNLOAD_BYPASS = new Set([]);

const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const displayName=()=>profile?.username||"ROW.GG member";
const validName=n=>/^[A-Za-z0-9_]{3,20}$/.test(n);
function toast(s){toastEl.textContent=s;toastEl.classList.add("show");setTimeout(()=>toastEl.classList.remove("show"),2600)} 
  
function go(path) {
  history.pushState({}, "", path);
  render();
  window.scrollTo({ top: 0, behavior: "smooth" });
}
function requireLogin(path) {
  const next = encodeURIComponent(path || (location.pathname + location.search + location.hash));
  location.replace(`/log-in?next=${next}`);
}

function getLoginDestination() {
  const next = new URLSearchParams(location.search).get("next");
  if (!next) return "/products";

  try {
    const destination = new URL(next, location.origin);
    if (destination.origin !== location.origin) return "/products";

    const path = destination.pathname.replace(/\/+$/, "") || "/";
    const allowed = /^(?:\/command-panel(?:\/(?:users|quests|products|roles|logs|commands))?|\/products(?:\/[a-z0-9-]+)?|\/roblox\/products(?:\/[a-z0-9-]+)?|\/free-fire\/products|\/quests(?:\/(?:shop|roclips))?|\/minigames(?:\/(?:quests|shop))?|\/faq|\/terms|\/privacy|\/purchase\/vip|\/downloads)$/i.test(path);
    return allowed ? path + destination.search + destination.hash : "/products";
  } catch {
    return "/products";
  }
}
document.addEventListener("click",e=>{const a=e.target.closest("a");if(a&&a.origin===location.origin&&!a.target){e.preventDefault();go(a.pathname+a.search+a.hash)}});
onpopstate=render;
async function loadProfile(){
 if(!sb||!user){profile=null;return}
 let result=await sb.from("profiles").select("id,username,roblox_user_id,roblox_username,roblox_avatar_url,discord_user_id,discord_username,discord_avatar_url").eq("id",user.id).maybeSingle();
 if(result.error && /discord_(user_id|username|avatar_url)/i.test(result.error.message||"")) result=await sb.from("profiles").select("id,username,roblox_user_id,roblox_username,roblox_avatar_url").eq("id",user.id).maybeSingle();
 if(result.error && /roblox_(user_id|username|avatar_url)/i.test(result.error.message||"")) result=await sb.from("profiles").select("id,username").eq("id",user.id).maybeSingle();
 if(!result.error)profile=result.data;
}

async function recordWebQuestEvent(eventType,page){
 if(!sb||!user||!crypto?.randomUUID)return;
 const body={action:"record_web_event",event_type:eventType,event_id:crypto.randomUUID()};
 if(page)body.page=page;
 try{await sb.functions.invoke("roclips-quests",{body})}catch{}
}

async function loadWalletBalance(){
 const value=document.querySelector("#rc-balance-value");
 if(!user){if(value)value.textContent="Sign in to view";return}
 if(!sb){if(value)value.textContent="Unavailable";return}
 if(value)value.textContent="Loading...";
 const {data,error}=await sb.from("rowgg_wallets").select("balance").eq("user_id",user.id).maybeSingle();
 if(error){if(value)value.textContent="Balance unavailable";return}
 rcBalance=Number(data?.balance??0);
 if(value)value.textContent=rcBalance.toLocaleString()+" RC";
}


function roclipsQuestsPage(){
 const tabs='<div class="arcade-tabs"><a class="active" href="/Quests/roclips">Quests</a><a href="/Quests/shop">Shop</a></div>';
 return '<section class="catalog minigames-page offers-page roclips-quests-page"><div class="arcade-page-top">'+tabs+'</div><div class="offers-intro"><div><div class="eyebrow"><span class="pulse-dot"></span> ROW.GG REWARDS / ROCLIPS</div><h1>Capture.<br><span class="gradient">Complete. Earn.</span></h1><p>Connect ROCLIPS to your ROW.GG account. Eligible activity reported by the connected app updates quests and adds RC to your wallet.</p><div class="rc-wallet-card"><div class="rc-wallet-icon">◈</div><div class="rc-wallet-copy"><span>YOUR ROW COINS</span><strong id="rc-balance-value">'+(user?"Loading...":"Sign in to view")+'</strong><small>Available account balance</small></div><span class="rc-wallet-label">RC WALLET</span></div></div><div class="offers-hero-art"><div class="offers-orbit"></div><div class="offers-hero-core">R</div><span class="offers-float offers-float-one">＋ RC</span><span class="offers-float offers-float-two">✦</span></div></div><div class="roclips-connect-card"><div><div class="eyebrow">DEVICE CONNECTION</div><h2>Connect ROCLIPS</h2><p>Generate a one-time code, then enter it in ROCLIPS → Settings → ROW.GG account. The code expires after 10 minutes and can only be used once.</p></div><button class="btn" id="roclips-generate-code" type="button">Generate connection code</button><div class="roclips-code-wrap" id="roclips-code-wrap" hidden><span>YOUR ONE-TIME CODE</span><strong id="roclips-pairing-code"></strong><small id="roclips-code-expiry">Expires in 10 minutes</small></div><div class="roclips-devices" id="roclips-devices"><span class="muted">Loading connected devices…</span></div></div><section class="offers-category"><div class="offers-section-heading"><div><div class="eyebrow">COMPLETE ACTIVITIES</div><h2>Available quests</h2><p>RC is credited by the server after checking the connected installation, event ID, cooldowns and quest eligibility. Recording duration is reported by the app.</p></div><span class="offers-count" id="roclips-quest-count">LOADING</span></div><div class="roclips-quest-grid" id="roclips-quest-grid"><div class="loading-line">Loading quests…</div></div></section><p class="minigames-footnote">Website and account quests use ROW.GG activity. ROCLIPS quests require a connected installation. ROW.GG checks device tokens, event IDs, cooldowns and reward eligibility; activity details such as clip duration are reported by the desktop app.</p></section>';
}
async function initRoclipsQuests(){
 loadWalletBalance();
 const grid=document.querySelector("#roclips-quest-grid");
 const count=document.querySelector("#roclips-quest-count");
 const devices=document.querySelector("#roclips-devices");
 const generate=document.querySelector("#roclips-generate-code");
 if(!sb||!user){grid.innerHTML='<div class="empty-state">Sign in to view your quests.</div>';return}
 const load=async()=>{
  const {data,error}=await sb.functions.invoke("roclips-quests",{body:{action:"list_quests"}});
  if(error||data?.error){grid.innerHTML='<div class="empty-state">'+esc(data?.error||error?.message||"Could not load quests.")+'</div>';return}
  const quests=data?.quests||[];
  count.textContent=quests.length+" QUESTS";
  grid.innerHTML=quests.length?quests.map(q=>{
   const progress=Math.max(0,Math.min(Number(q.progress)||0,Number(q.target_count)||1));
   const target=Math.max(1,Number(q.target_count)||1);
   const pct=Math.round(progress/target*100);
   const done=Boolean(q.claimed),completed=Boolean(q.completed);
   return '<article class="roclips-quest-card '+(done?"is-complete":"")+'"><div class="roclips-quest-top"><span class="minigame-type">'+esc(q.category||"ROCLIPS")+'</span><span class="roclips-quest-reward">+'+Number(q.reward_rc||0)+' RC</span></div><h3>'+esc(q.title)+'</h3><p>'+esc(q.description)+'</p><div class="roclips-progress"><span style="width:'+pct+'%"></span></div><div class="roclips-quest-bottom"><small>'+progress+' / '+target+'</small><b>'+(done?"✓ CLAIMED":pct+"%")+'</b></div><button type="button" class="roclips-claim-button '+(completed&&!done?"is-ready":"is-locked")+'" data-claim-quest="'+esc(q.id)+'" '+(!completed||done?"disabled":"")+'>'+(done?"Claimed":completed?"Claim reward":"Requirements incomplete")+'</button></article>';
  }).join(""):'<div class="empty-state">No active ROCLIPS quests are available yet.</div>';
  const list=data?.devices||[];
  devices.innerHTML=list.length?'<div class="roclips-devices-title">CONNECTED INSTALLATIONS</div>'+list.map(d=>'<div class="roclips-device-row"><span><b>'+esc(d.device_name||"ROCLIPS PC")+'</b><small>Last seen '+esc(new Date(d.last_seen_at).toLocaleString())+'</small></span><button type="button" data-roclips-revoke="'+esc(d.id)+'">Disconnect</button></div>').join(""):'<div class="roclips-devices-title">NO CONNECTED INSTALLATIONS</div><small>Connect the app to start syncing quest progress.</small>';
 };
 await load();
 grid.onclick=async e=>{
  const button=e.target.closest("[data-claim-quest]");
  if(!button||button.disabled)return;
  const questId=button.dataset.claimQuest;
  button.disabled=true;button.textContent="Security check…";
  const captchaToken=await requestTurnstileToken("quest_claim","Claim your quest reward","Complete the security check before claiming this quest's RC reward.");
  if(!captchaToken){button.disabled=false;button.textContent="Claim reward";return}
  const {data,error}=await sb.functions.invoke("roclips-quests",{body:{action:"claim_quest",quest_id:questId,captcha_token:captchaToken}});
  if(error||!data?.success){toast(data?.error||error?.message||"Could not claim this quest.");button.disabled=false;button.textContent="Claim reward";return}
  toast("Quest reward claimed: +"+Number(data.claim?.reward_rc||0)+" RC");
  await load();await loadWalletBalance();
 };
 generate.onclick=async()=>{
  generate.disabled=true;generate.textContent="Generating…";
  let {data,error}=await sb.functions.invoke("roclips-quests",{body:{action:"create_pairing_code"}});
  if(data?.captcha_required){
   const captchaToken=await requestTurnstileToken("roclips_pairing","Protect ROCLIPS pairing","Complete the security check after repeated pairing-code requests.");
   if(!captchaToken){generate.disabled=false;generate.textContent="Generate new code";return}
   ({data,error}=await sb.functions.invoke("roclips-quests",{body:{action:"create_pairing_code",captcha_token:captchaToken}}));
  }
  generate.disabled=false;generate.textContent="Generate new code";
  if(error||data?.error){toast(data?.error||error?.message||"Could not create a code.");return}
  document.querySelector("#roclips-code-wrap").hidden=false;
  document.querySelector("#roclips-pairing-code").textContent=data.code;
  document.querySelector("#roclips-code-expiry").textContent="Expires in "+Math.round((data.expires_in_seconds||600)/60)+" minutes · one use only";
 };
 devices.onclick=async e=>{
  const button=e.target.closest("[data-roclips-revoke]");
  if(!button)return;
  button.disabled=true;button.textContent="Disconnecting…";
  const {data,error}=await sb.functions.invoke("roclips-quests",{body:{action:"revoke_device",device_id:button.dataset.roclipsRevoke}});
  if(error||data?.error){toast(data?.error||error?.message||"Could not disconnect device.");button.disabled=false;button.textContent="Disconnect";return}
  toast("ROCLIPS installation disconnected.");await load();
 };
}


  function showLogoutModal() {
  if (document.querySelector("#logout-modal")) return;

  const modal = document.createElement("div");
  modal.id = "logout-modal";
  modal.innerHTML = `
    <div class="logout-dialog" role="dialog" aria-modal="true"
         aria-labelledby="logout-title">
      <h2 id="logout-title">Log Out</h2>
      <div class="logout-divider"></div>
      <p>Are you sure you want to log out?</p>
      <div class="logout-actions">
        <button type="button" class="logout-cancel">Cancel</button>
        <button type="button" class="logout-confirm">Log Out</button>
      </div>
    </div>
  `;

  document.body.appendChild(modal);

  const close = () => modal.remove();

  modal.querySelector(".logout-cancel").onclick = close;

  modal.addEventListener("click", e => {
    if (e.target === modal) close();
  });

  modal.querySelector(".logout-confirm").onclick = async () => {
    const button = modal.querySelector(".logout-confirm");
    button.disabled = true;
    button.textContent = "Logging out…";

    if (sb) {
      const { error } = await sb.auth.signOut();

      if (error) {
        button.disabled = false;
        button.textContent = "Log Out";
        toast(error.message);
        return;
      }
    }

    user = null;
    profile = null;
    chatStarted = false;

    if (channel && sb) await sb.removeChannel(channel);

    channel = null;
    close();
    navRender();
    go("/");
  };

  modal.querySelector(".logout-cancel").focus();
}
function navRender(){
 const panelLink=document.querySelector("#sidebar-command-panel");
 if(panelLink)panelLink.hidden=!panelRole(user);
 if(!user){nav.innerHTML='<a class="nav-login" href="/log-in">Log in</a>';}
 else {nav.innerHTML='<a class="vip-nav" href="/purchase/Vip">VIP</a>';}
 const rowggName=displayName();
 const robloxName=profile?.roblox_username||"";
 const avatar=profile?.roblox_avatar_url||"";
 const avatarEl=document.querySelector("#sidebar-avatar");
 const displayEl=document.querySelector("#sidebar-display");
 const usernameEl=document.querySelector("#sidebar-username");
 if(avatarEl){avatarEl.innerHTML=avatar?`<img src="${esc(avatar)}" alt="Roblox avatar">`:esc(rowggName.slice(0,1).toUpperCase());}
 if(displayEl)displayEl.textContent=rowggName;
 if(usernameEl)usernameEl.textContent=user?(robloxName?`@${robloxName}`:`@${rowggName}`):"Sign in to your account";
 const logout=document.querySelector("#site-menu-logout");
 if(logout)logout.hidden=!user;
 window.dispatchEvent(new Event("rowgg:auth-change"));
}
async function refresh(){
 if(sb){const {data:{session}}=await sb.auth.getSession();user=session?.user||null;await loadProfile()}
 navRender();
}
async function getNames(ids){
 const unique=[...new Set((ids||[]).filter(Boolean))];
 if(!sb||!unique.length)return {};
 const {data}=await sb.from("profiles").select("id,username").in("id",unique);
 return Object.fromEntries((data||[]).map(x=>[x.id,x.username]));
}
function home(){
 return `<section class="hero">
 <div class="hero-copy reveal"><div class="eyebrow"><span class="pulse-dot"></span> A better way to discover</div>
 <h1>Find your next<br><span class="gradient">favorite tool.</span></h1>
 <p class="copy">Explore a curated collection of applications. Discover products, compare details and find what works for you.</p>
 <div class="hero-actions"><a class="btn" href="/products">Browse Products <span>↗</span></a><a class="btn ghost" href="/sign-up">Join ROW.GG</a></div>
 <div class="hero-stats"><div><b>14</b><span>PRODUCTS</span></div><div><b>01</b><span>COMMUNITY</span></div><div><b>∞</b><span>POSSIBILITIES</span></div></div></div>
 <div class="showcase-wrap reveal"><div class="orbit orbit-one"></div><div class="orbit orbit-two"></div><div class="showcase"><div class="showcase-top"><span class="muted">ROW.GG / PRODUCTS</span><span class="live-pill"><i></i> LIVE COLLECTION</span></div>
 ${[{name:"Madium",image:"images/app1.png"},{name:"Solara",image:"images/app2.png"},{name:"Codex",image:"images/app3.png"},{name:"Delta",image:"images/app4.png"}].map(x=>`<div class="row"><img class="appicon" src="${x.image}" alt="${x.name}"><span><b>${x.name}</b><small>ROW.GG application</small></span><em>Available</em></div>`).join("")}<div class="showcase-bottom"><span>14 products in collection</span><span class="mini-bars"><i></i><i></i><i></i><i></i><i></i></span></div></div><div class="float-chip chip-a">✦ Curated tools</div><div class="float-chip chip-b">★ Community rated</div></div></section>
 <section class="sectionhead reveal"><div><div class="eyebrow">Explore ROW.GG</div><h2>Built for <span class="gradient">discovery.</span></h2><p>Everything you need to find your next favorite application.</p></div><a class="text-link" href="/products">Explore collection ↗</a></section>
 <section class="feature-grid"><article class="feature-card reveal"><div class="feature-icon">⌕</div><h3>Find faster</h3><p>Search the collection and get straight to the tools you're looking for.</p></article><article class="feature-card reveal"><div class="feature-icon">★</div><h3>Community reviews</h3><p>See ratings and feedback shared by the ROW.GG community.</p></article><article class="feature-card reveal"><div class="feature-icon">◉</div><h3>Stay connected</h3><p>Join the general chat and connect with other members.</p></article></section>
 <footer class="site-footer"><span>© ROW.GG</span><span><a href="/privacy">Privacy</a>　<a href="/terms">Terms</a>　<a href="#" target="_blank" rel="noopener">YouTube — add link</a>　<a href="https://discord.gg/tEZUkXa97" target="_blank" rel="noopener">Discord ↗</a></span></footer>`;
}
function card(p,base=currentCatalogBase){
 const r=productRatings[p.slug],rating=r?.avg?Number(r.avg).toFixed(1):"—",count=r?.count||0;
 return `<article class="card reveal" data-name="${esc(p.name.toLowerCase())}">
  <a class="card-art-link" href="${base}/${p.slug}" aria-label="Open ${esc(p.name)} details">
   <div class="art">
    <img class="art-preview" src="${esc(p.cardImage)}" alt="${esc(p.name)}" loading="lazy" onerror="this.onerror=null;this.src='${esc(p.image)}'">
    <span class="art-name">${esc(p.name)}</span><i class="art-arrow">↗</i>
    <div class="art-description" aria-hidden="true"><span class="art-description-label">ABOUT THIS PRODUCT</span><p>${esc(p.desc)}</p><span class="art-description-hint">Open details ↗</span></div>
   </div>
  </a>
  <div class="card-meta"><span class="card-app-identity"><span class="card-logo-slot"><span class="logo-monogram">${esc(p.name.slice(0,2).toUpperCase())}</span><img src="${esc(p.logoImage)}" alt="${esc(p.name)} logo" loading="lazy" onerror="this.onerror=null;this.src='${esc(p.image)}'"></span><span>APPLICATION</span></span><span class="available"><i></i> Available</span></div>
  <h3>${esc(p.name)}</h3><div class="cardfoot"><span>★ ${rating} <small>(${count})</small></span><a href="${base}/${p.slug}">Details ↗</a></div>
 </article>`;
}
async function loadRatings(){
 productRatings={};
 if(!sb)return;
 const {data,error}=await sb.from("app_reviews").select("app_slug,rating");
 if(error)return;
 const grouped={};
 (data||[]).forEach(r=>{(grouped[r.app_slug]??=[]).push(Number(r.rating)||0)});
 Object.entries(grouped).forEach(([slug,vals])=>productRatings[slug]={avg:vals.reduce((a,b)=>a+b,0)/vals.length,count:vals.length});
}
function dropdown(id,currentLabel,options,extraClass=""){
 return `<div class="pill-dropdown ${extraClass}" data-dropdown>
  <input type="hidden" id="${id}" value="${options[0].value}">
  <button class="dropdown-trigger" type="button" aria-haspopup="listbox" aria-expanded="false"><span class="dropdown-value">${esc(currentLabel)}</span><span class="dropdown-chevron" aria-hidden="true">⌄</span></button>
  <div class="dropdown-menu" role="listbox" hidden>${options.map(option=>`<button type="button" class="dropdown-option" role="option" aria-selected="${option.value===options[0].value}" data-dropdown-value="${esc(option.value)}">${esc(option.label)}</button>`).join("")}</div>
 </div>`;
}
function wireDropdowns(){
 document.querySelectorAll("[data-dropdown]").forEach(root=>{
  const trigger=root.querySelector(".dropdown-trigger"),menu=root.querySelector(".dropdown-menu"),value=root.querySelector('input[type="hidden"]');
  trigger.onclick=event=>{
   event.stopPropagation();
   document.querySelectorAll("[data-dropdown] .dropdown-menu").forEach(other=>{if(other!==menu){other.hidden=true;other.parentElement.querySelector(".dropdown-trigger").setAttribute("aria-expanded","false")}});
   menu.hidden=!menu.hidden;trigger.setAttribute("aria-expanded",String(!menu.hidden));
  };
  root.querySelectorAll("[data-dropdown-value]").forEach(option=>{
   option.onclick=()=>{
    value.value=option.dataset.dropdownValue;
    trigger.querySelector(".dropdown-value").textContent=option.textContent;
    root.querySelectorAll("[data-dropdown-value]").forEach(item=>item.setAttribute("aria-selected",String(item===option)));
    menu.hidden=true;trigger.setAttribute("aria-expanded","false");
    value.dispatchEvent(new Event("change",{bubbles:true}));
   };
  });
 });
}
document.addEventListener("click",()=>{
 document.querySelectorAll("[data-dropdown] .dropdown-menu").forEach(menu=>{
  menu.hidden=true;menu.parentElement.querySelector(".dropdown-trigger").setAttribute("aria-expanded","false");
 });
});
async function resolveCatalogItems(base,defaults){
 const catalogKey=base.toLowerCase().includes("roblox")?"roblox":"products";
 if(!sb)return defaults;
 const {data,error}=await sb.from("rowgg_product_overrides").select("catalog,slug,name,description,official_url,card_image,detail_image,logo_image,active,sort_order").eq("catalog",catalogKey).order("sort_order").order("name");
 if(error)return defaults;
 const overrides=data||[];
 const bySlug=new Map(overrides.map(row=>[String(row.slug).toLowerCase(),row]));
 const merged=defaults.map((item,index)=>{
  const row=bySlug.get(String(item.slug).toLowerCase());
  if(!row)return {...item,active:true,sort_order:index};
  bySlug.delete(String(item.slug).toLowerCase());
  return {...item,name:row.name,desc:row.description,url:row.official_url||"#",cardImage:row.card_image||item.cardImage,detailImage:row.detail_image||item.detailImage,logoImage:row.logo_image||item.logoImage,active:row.active,sort_order:row.sort_order};
 });
 for(const row of bySlug.values()){
  const item=withIndependentProductImages({slug:row.slug,name:row.name,desc:row.description,image:"images/app-placeholder.svg",url:row.official_url||"#",active:row.active,sort_order:row.sort_order},catalogKey);
  item.cardImage=row.card_image||item.cardImage;item.detailImage=row.detail_image||item.detailImage;item.logoImage=row.logo_image||item.logoImage;
  merged.push(item);
 }
 return merged.filter(item=>item.active!==false).sort((a,b)=>(Number(a.sort_order)||0)-(Number(b.sort_order)||0));
}
async function catalog(base="/products",items=products,title="Explore products.",description="Search the ROW.GG application collection or sort by community rating."){
 currentCatalogBase=base;
 items=await resolveCatalogItems(base,items);
 app.innerHTML=`<section class="catalog reveal"><div class="eyebrow">The collection</div><h1>${title}</h1><p>${description}</p><div class="tools"><label class="searchbox"><span>⌕</span><input id="search" placeholder="Search products…" autocomplete="off"></label>${dropdown("sort","Default sorting",[{value:"default",label:"Default sorting"},{value:"high",label:"Highest rated"},{value:"low",label:"Lowest rated"}],"sort-dropdown")}</div><div class="result-count" id="result-count">${items.length} applications</div></section><section class="grid" id="grid"><div class="loading-line">Loading collection…</div></section>`;
 await loadRatings();
 wireDropdowns();
 const search=document.querySelector("#search"),sort=document.querySelector("#sort"),grid=document.querySelector("#grid"),count=document.querySelector("#result-count");
 const update=()=>{
  const q=search.value.trim().toLowerCase();
  let list=items.filter(x=>(x.name+" "+x.desc).toLowerCase().includes(q));
  if(sort.value!=="default")list.sort((a,b)=>{
   const av=productRatings[a.slug]?.avg,bv=productRatings[b.slug]?.avg;
   if(av==null&&bv==null)return 0;if(av==null)return 1;if(bv==null)return -1;
   return sort.value==="high"?bv-av:av-bv;
  });
  count.textContent=`${list.length} application${list.length===1?"":"s"} found`;
  grid.innerHTML=list.length?list.map(x=>card(x,base)).join(""):'<div class="empty-state">No matching products. Try another search.</div>';
  revealElements();
 };
 search.oninput=update;sort.onchange=update;update();
}
async function detail(slug,base="/products",items=products){
 items=await resolveCatalogItems(base,items);
 const p=items.find(x=>String(x.slug).toLowerCase()===String(slug).toLowerCase());
 if(!p){app.innerHTML='<p>Product not found. <a href="/products">Back to products</a></p>';return}
 if(slug.toLowerCase()==="roclips"){
  app.innerHTML=`<section class="detail roclips-detail"><div class="detailart"><div class="detail-logo-box"><span class="logo-monogram">R</span><img src="images/app13.png" alt="ROCLIPS" onerror="this.style.display='none'"></div><div class="detail-glow"></div></div><div class="detail-info"><div class="eyebrow">ROW.GG / ROCLIPS</div><h1>ROCLIPS</h1><p>${esc(p.desc)}</p><div class="product-facts"><span><i></i> Windows desktop app</span><span>ROW.GG quest integration</span></div><h2>ROCLIPS project</h2><p>Open the ROCLIPS project page to view its source and setup information. Connect your installation from the app's Settings page using a one-time code from ROW.GG Quests.</p><a class="btn" href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">View ROCLIPS ↗</a><a class="btn ghost" href="/Quests/roclips">ROCLIPS Quests</a></div></section>`;
  revealElements();
  return;
 }
 app.innerHTML='<div class="loading-line">Loading product details…</div>';
 let reviews=[];
 if(sb){const r=await sb.from("app_reviews").select("*").eq("app_slug",slug).order("created_at",{ascending:false}).limit(50);reviews=r.data||[]}
 const names=await getNames(reviews.map(r=>r.user_id));
 const avg=reviews.length?(reviews.reduce((a,r)=>a+(Number(r.rating)||0),0)/reviews.length).toFixed(1):"—";
 const robloxLinked=Boolean(profile?.roblox_user_id&&profile?.roblox_username);
 const downloadIsPublic=PUBLIC_DOWNLOAD_BYPASS.has(p.slug);
 const downloadAction=(robloxLinked||downloadIsPublic)
  ? `<div class="row-download-panel">
      <div class="row-download-actions">
        <button class="btn" type="button" disabled title="Download setup is coming soon">Download</button>
        <button class="btn ghost" type="button" disabled title="Quest link will be added later">Quest Link · Coming soon</button>
        <button class="btn ghost" type="button" disabled title="YouTube link will be added later">YouTube · Coming soon</button>
      </div>
      <button class="btn row-claim-button" type="button" disabled>Claim · Coming soon</button>
      <p class="muted">Download links and quest verification are not configured yet.</p>
    </div>`
  : `<div class="download-locked"><b>Download locked</b><p>Link your Roblox account to unlock application downloads.</p><a class="btn ghost" href="/account/settings">Link Roblox account</a></div>`;
 app.innerHTML=`<section class="detail"><div class="detailart reveal">
  <div class="detail-logo-box"><span class="logo-monogram">${esc(p.name.slice(0,2).toUpperCase())}</span><img src="${esc(p.detailImage)}" alt="${esc(p.name)}" onerror="this.onerror=null;this.src='${esc(p.image)}'"></div>
  <div class="detail-glow"></div>
</div><div class="detail-info reveal"><div class="eyebrow">ROW.GG / ${slug.toUpperCase()}</div><h1>${p.name}</h1><div class="detail-rating">★ ${avg} <span>(${reviews.length} reviews)</span></div><p>${p.desc}</p><div class="product-facts"><span><i></i> Available</span><span>Version 1.0.0</span></div><h2>Official website</h2><p>Continue to the publisher's official website for product information and downloads.</p>${downloadAction}</div>
 <section class="reviews reveal"><div class="reviews-heading"><div><div class="eyebrow">Community feedback</div><h2>Ratings & reviews</h2></div><span class="review-total">${reviews.length} reviews</span></div><form class="reviewform" id="reviewform">${dropdown("rating","★★★★★ 5 stars",[{value:"5",label:"★★★★★ 5 stars"},{value:"4",label:"★★★★☆ 4 stars"},{value:"3",label:"★★★☆☆ 3 stars"},{value:"2",label:"★★☆☆☆ 2 stars"},{value:"1",label:"★☆☆☆☆ 1 star"}],"rating-dropdown")}<textarea id="reviewtext" maxlength="2000" rows="2" placeholder="Share your experience…"></textarea><button class="btn">Post review ↗</button></form><div class="review-list">${reviews.map(r=>`<div class="review"><div class="review-top"><b>★ ${Number(r.rating)||0}/5</b><span>${esc(names[r.user_id]||"ROW.GG member")}</span></div><p>${esc(r.review_text||"No comment")}</p></div>`).join("")||'<p class="muted">No reviews yet. Be the first to share your experience.</p>'}</div></section></section>`;
 wireDropdowns();
 document.querySelector("#reviewform").onsubmit=async e=>{
  e.preventDefault();if(!user){toast("Log in to post a review.");go("/log-in");return}if(!sb){toast("Supabase is not configured.");return}
  const button=e.currentTarget.querySelector("button");button.disabled=true;button.textContent="Checking…";
  const captchaToken=await requestTurnstileToken("product_review","Submit your product review","Complete the security check before posting your review.");
  if(!captchaToken){button.disabled=false;button.textContent="Post review ↗";return}
  const {data:previousReview}=await sb.from("app_reviews").select("id").eq("user_id",user.id).eq("app_slug",slug).maybeSingle();
  const {data,error}=await sb.functions.invoke("rowgg-security",{body:{action:"review_submit",app_slug:slug,rating:+document.querySelector("#rating").value,review_text:document.querySelector("#reviewtext").value.trim(),captcha_token:captchaToken}});
  if(error||!data?.success){toast(data?.error||error?.message||"Could not save your review.");button.disabled=false;button.textContent="Post review ↗";return}
  if(!previousReview){
   await Promise.all([
    recordWebQuestEvent("first_review"),
    recordWebQuestEvent("review_submitted")
   ]);
  }
  toast("Review saved");detail(slug,base);
 };
 revealElements();
}

function policyPage(kind){
 const privacy = kind === "privacy";
 const title = privacy ? "Privacy <span class='gradient'>Policy.</span>" : "Terms of <span class='gradient'>Service.</span>";
 const updated = "November 28, 2026";
 const sections = privacy ? `
 <article class="policy-item"><h2>1. Information ROW.GG handles</h2><p>Depending on the features you use, ROW.GG may handle your display name, email address, account identifier, profile details, product reviews, ratings, chat messages and media you choose to upload. If you connect a Roblox account, we receive the Roblox profile information returned by Roblox, such as your Roblox user ID, username and profile image.</p><p>Supabase provides account authentication, database and file-storage services. Your password is handled by Supabase Authentication; ROW.GG's website code does not store your password as plain text.</p></article>
 <article class="policy-item"><h2>2. How information is used</h2><p>We use information to create and secure accounts, show profiles, display reviews, provide community chat and uploads, send account-related emails, prevent abuse, troubleshoot issues and improve ROW.GG.</p></article>
 <article class="policy-item"><h2>3. Service providers and external services</h2><p>ROW.GG relies on third-party services to operate. These may include Supabase for authentication, databases and storage; Mailjet for transactional verification emails; Vercel for website hosting and performance measurement; and GIPHY when you use GIF search. These providers process information under their own terms and privacy policies. Links to services such as Discord and Roblox take you to third-party platforms.</p></article>
 <article class="policy-item"><h2>4. Cookies and session storage</h2><p>Supabase may store authentication session information in your browser so you can remain signed in. Disabling browser storage may affect sign-in and other website features.</p></article>
 <article class="policy-item"><h2>5. Sharing and public content</h2><p>Your display name, public profile details, reviews and chat messages may be visible to other ROW.GG visitors or members according to the feature. Do not post passwords, verification codes, private contact details or other information you do not want others to see. We do not sell personal information. We may disclose information when reasonably necessary to protect the service, respond to lawful requests or address security and abuse issues.</p></article>
 <article class="policy-item"><h2>6. Retention and account requests</h2><p>We keep information for as long as it is needed to provide the service, maintain security, meet legal obligations or resolve disputes. You may request help with correcting or deleting account information through the ROW.GG community contact channel. Some information may remain in backups or records where retention is required or reasonably necessary.</p></article>
 <article class="policy-item"><h2>7. Security</h2><p>We use access controls and security features provided by our service providers and take reasonable steps to protect information. No online service can guarantee absolute security. Never share your password or one-time verification code.</p></article>
 <article class="policy-item"><h2>8. Age and guardian guidance</h2><p>Use ROW.GG only if you are permitted to use online services under the laws that apply where you live. If you need a parent or guardian's permission under those laws, obtain it before using the service.</p></article>
 <article class="policy-item"><h2>9. Changes and contact</h2><p>We may update this policy as ROW.GG changes. The latest version will be posted on this page with its update date. For privacy questions or requests, contact the ROW.GG team through our <a href="https://discord.gg/tEZUkXa97" target="_blank" rel="noopener noreferrer">community Discord</a>.</p></article>`
 : `
 <article class="policy-item"><h2>1. Accepting these terms</h2><p>By creating an account or using ROW.GG, you agree to these Terms of Service and the Privacy Policy. If you do not agree, do not use the service. If you are not legally able to accept these terms where you live, obtain any permission required from a parent or guardian.</p></article>
 <article class="policy-item"><h2>2. The ROW.GG service</h2><p>ROW.GG is a community website for discovering applications, reading and posting reviews, chatting with members and using related features. Features may change, be limited or become unavailable as the service develops.</p></article>
 <article class="policy-item"><h2>3. Your account</h2><p>Provide accurate account information, keep your sign-in details private and take responsibility for activity performed through your account. You must not impersonate another person, share verification codes or attempt to access another user's account.</p></article>
 <article class="policy-item"><h2>4. Community conduct</h2><p>You must not harass, threaten, bully, spam, defraud or exploit others; post unlawful, hateful or sexually explicit content; upload malicious files; submit fake or manipulated reviews; interfere with website operation; or attempt unauthorized access to ROW.GG, its users or its providers.</p></article>
 <article class="policy-item"><h2>5. User content</h2><p>You remain responsible for content you submit, including reviews, chat messages and uploaded media. You must have the rights and permissions needed to share it. By submitting content, you give ROW.GG permission to host, store, display and technically process it only as needed to operate, maintain and improve the service. Do not submit private information about other people without permission.</p></article>
 <article class="policy-item"><h2>6. Reviews and third-party products</h2><p>Reviews should reflect genuine experiences and must not be deceptive. Application names, logos, downloads and external links may belong to third parties. ROW.GG does not own or control third-party services and is not responsible for their content, availability, security or policies. Check a third party's terms before using its products.</p></article>
 <article class="policy-item"><h2>7. Intellectual property</h2><p>ROW.GG's original website design, branding and materials are protected by applicable intellectual-property laws. You may not copy, modify or redistribute ROW.GG materials in a way that violates those rights. Third-party names and assets remain the property of their respective owners.</p></article>
 <article class="policy-item"><h2>8. Moderation and account restrictions</h2><p>We may remove content, restrict features or suspend accounts when we reasonably believe these terms have been violated, the service is at risk, or action is needed to comply with law. Where appropriate, you may contact the team to ask for a review.</p></article>
 <article class="policy-item"><h2>9. Availability and disclaimers</h2><p>ROW.GG is provided on an “as available” basis. We do not guarantee uninterrupted operation, error-free content or the suitability of third-party applications. To the extent permitted by applicable law, ROW.GG disclaims warranties that cannot legally be excluded.</p></article>
 <article class="policy-item"><h2>10. Changes, governing law and contact</h2><p>We may update these terms as the service develops. Updated terms will appear on this page with a revised date. Applicable consumer and other mandatory laws remain in effect. For questions, contact the ROW.GG team through our <a href="https://discord.gg/tEZUkXa97" target="_blank" rel="noopener noreferrer">community Discord</a>.</p></article>`;
 app.innerHTML = `<section class="catalog policy-page"><div class="eyebrow">ROW.GG / LEGAL</div><h1>${title}</h1><p class="policy-intro">${privacy ? "How ROW.GG handles information when you use our website and community features." : "The rules for using ROW.GG and participating in its community."}</p><p class="policy-updated">Last updated: ${updated}</p><div class="policy-content">${sections}</div><div class="policy-bottom"><a class="btn ghost" href="/">Back to home</a><a class="text-link" href="${privacy?"/terms":"/privacy"}">${privacy?"Read Terms of Service":"Read Privacy Policy"} ↗</a></div></section>`;
}

function passwordResetRequestPage(){
 app.innerHTML=`<section class="authwrap"><div class="auth reveal is-visible"><div class="auth-mark">R</div><div class="eyebrow">ROW.GG ACCOUNT RECOVERY</div><h1>Reset your <span class="gradient">password.</span></h1><p>Enter your account email and we'll send a secure reset link.</p><form id="password-reset-form"><div class="field"><label for="reset-email">EMAIL</label><input id="reset-email" type="email" autocomplete="email" required></div><button class="btn auth-submit" type="submit">Send reset link</button><div id="reset-message" aria-live="polite"></div></form><p class="auth-switch"><a href="/log-in">Back to log in</a></p></div></section>`;
 document.querySelector("#password-reset-form").onsubmit=async e=>{
  e.preventDefault();const form=e.currentTarget,button=form.querySelector("button"),message=document.querySelector("#reset-message"),email=document.querySelector("#reset-email").value.trim();
  if(!sb){message.className="error";message.textContent="Supabase is not configured.";return}
  button.disabled=true;button.textContent="Checking…";
  const captchaToken=await requestTurnstileToken("password_reset","Protect password recovery","Complete the security check before we send a password reset email.");
  if(!captchaToken){button.disabled=false;button.textContent="Send reset link";return}
  const {error}=await sb.auth.resetPasswordForEmail(email,{redirectTo:location.origin+"/reset-password",captchaToken});
  if(error){message.className="error";message.textContent=error.message;button.disabled=false;button.textContent="Send reset link";return}
  message.className="message";message.textContent="If an account exists for that email, a password reset link has been sent.";
  button.textContent="Email requested";
 };
}
function passwordResetCompletePage(){
 if(!user||!passwordRecoveryMode){app.innerHTML='<section class="authwrap"><div class="auth"><h1>Open your reset link.</h1><p>Use the password reset link sent to your email to continue.</p><a class="btn" href="/forgot-password">Request another link</a></div></section>';return}
 app.innerHTML=`<section class="authwrap"><div class="auth reveal is-visible"><div class="auth-mark">R</div><div class="eyebrow">ROW.GG ACCOUNT RECOVERY</div><h1>Choose a new <span class="gradient">password.</span></h1><form id="password-complete-form"><div class="field"><label for="recovery-password">NEW PASSWORD</label><input id="recovery-password" type="password" minlength="8" autocomplete="new-password" required></div><button class="btn auth-submit" type="submit">Update password</button><div id="recovery-message" aria-live="polite"></div></form></div></section>`;
 document.querySelector("#password-complete-form").onsubmit=async e=>{
  e.preventDefault();const button=e.currentTarget.querySelector("button"),message=document.querySelector("#recovery-message"),password=document.querySelector("#recovery-password").value;
  if(password.length<8){message.className="error";message.textContent="Use at least 8 characters.";return}
  button.disabled=true;button.textContent="Updating…";
  const {error}=await sb.auth.updateUser({password});
  if(error){message.className="error";message.textContent=error.message;button.disabled=false;button.textContent="Update password";return}
  passwordRecoveryMode=false;toast("Your password has been updated.");go("/account/settings");
 };
}

function auth(signup){
 const requestedNext = new URLSearchParams(location.search).get("next");
 const nextQuery = requestedNext ? `?next=${encodeURIComponent(requestedNext)}` : "";
 const authSwitch = signup
  ? `Already registered? <a href="/log-in${nextQuery}">Log in</a>`
  : `New here? <a href="/sign-up${nextQuery}">Create an account</a><span> · </span><a href="/forgot-password">Forgot password?</a>`;
 const displayField=signup?`<div class="field"><label for="displayname">DISPLAY NAME</label><input id="displayname" minlength="3" maxlength="20" pattern="[A-Za-z0-9_]+" placeholder="Your display name" autocomplete="nickname" required><small>3–20 characters · letters, numbers and underscores</small></div>`:"";
 const passwordField=`<div class="field"><label for="password">PASSWORD</label><div class="password-input-wrap"><input id="password" type="password" minlength="8" autocomplete="${signup?"new-password":"current-password"}" required><button class="password-toggle" type="button" data-password-target="password" aria-label="Show password" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg></button></div>${signup?`<div class="password-strength" id="password-strength" aria-live="polite"><div class="password-strength-top"><span>Password strength</span><strong id="password-strength-label">Enter a password</strong></div><div class="password-strength-meter" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div><ul class="password-rules" id="password-rules"><li data-rule="length">At least 8 characters</li><li data-rule="upper">One uppercase letter</li><li data-rule="lower">One lowercase letter</li><li data-rule="number">One number</li><li data-rule="symbol">One special character</li></ul></div>`:""}</div>`;
 const confirmField=signup?`<div class="field"><label for="confirm-password">CONFIRM PASSWORD</label><div class="password-input-wrap"><input id="confirm-password" type="password" autocomplete="new-password" required><button class="password-toggle" type="button" data-password-target="confirm-password" aria-label="Show confirm password" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg></button></div><small id="password-match" class="password-match" aria-live="polite">Re-enter your password to confirm it.</small></div>`:"";
 app.innerHTML=`<section class="authwrap"><div class="auth reveal"><div class="auth-mark">R</div><div class="eyebrow">ROW.GG ACCOUNT</div><h1>${signup?"Create your account.":"Welcome back."}</h1><p>${signup?"Join ROW.GG to review products and chat.":"Log in to continue to ROW.GG."}</p><form id="authform">${displayField}<div class="field"><label for="email">EMAIL</label><input id="email" type="email" autocomplete="email" required></div>${passwordField}${confirmField}<button class="btn auth-submit" type="submit">${signup?"Create account":"Log in"}</button><div id="formmsg" aria-live="polite"></div></form><p class="auth-switch">${authSwitch}</p></div></section>`;
 const passwordInput=document.querySelector("#password");
 const confirmInput=signup?document.querySelector("#confirm-password"):null;
 document.querySelectorAll(".password-toggle").forEach(toggle=>{
  toggle.addEventListener("click",()=>{
   const input=document.getElementById(toggle.dataset.passwordTarget);
   const show=input.type==="password";
   input.type=show?"text":"password";
   toggle.setAttribute("aria-label",show?"Hide password":"Show password");
   toggle.setAttribute("aria-pressed",String(show));
   toggle.innerHTML=show
    ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 3 18 18M10.6 10.6a2 2 0 0 0 2.8 2.8"/><path d="M9.9 5.2A10.8 10.8 0 0 1 12 5c6.4 0 10 7 10 7a15 15 0 0 1-3.1 3.8M6.2 6.2C3.5 8 2 12 2 12s3.6 7 10 7c1 0 1.9-.2 2.8-.5"/></svg>'
    : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>';
  });
 });
 const passwordRules=[
  ["length",p=>p.length>=8],
  ["upper",p=>/[A-Z]/.test(p)],
  ["lower",p=>/[a-z]/.test(p)],
  ["number",p=>/[0-9]/.test(p)],
  ["symbol",p=>/[^A-Za-z0-9]/.test(p)]
 ];
 const getPasswordChecks=p=>passwordRules.map(([key,test])=>({key,passed:test(p)}));
 const passwordIsStrong=p=>getPasswordChecks(p).every(rule=>rule.passed);
 function updatePasswordFeedback(){
  if(!signup)return;
  const value=passwordInput.value,checks=getPasswordChecks(value),score=checks.filter(x=>x.passed).length;
  const labels=["Very weak","Very weak","Weak","Fair","Good","Strong"];
  const strength=document.querySelector("#password-strength");
  strength.dataset.score=String(score);
  document.querySelector("#password-strength-label").textContent=value?labels[score]:"Enter a password";
  strength.querySelectorAll(".password-strength-meter i").forEach((bar,index)=>bar.classList.toggle("filled",index<score));
  checks.forEach(rule=>{
   const item=document.querySelector(`[data-rule="${rule.key}"]`);
   item.classList.toggle("passed",rule.passed);
   item.setAttribute("aria-label",`${rule.passed?"Satisfied":"Not satisfied"}: ${item.textContent}`);
  });
  updatePasswordMatch();
 }
 function updatePasswordMatch(){
  if(!signup)return;
  const match=document.querySelector("#password-match"),confirmValue=confirmInput.value;
  if(!confirmValue){match.textContent="Re-enter your password to confirm it.";match.className="password-match";return}
  if(passwordInput.value===confirmValue){match.textContent="Passwords match.";match.className="password-match is-match"}
  else{match.textContent="Passwords do not match yet.";match.className="password-match is-mismatch"}
 }
 if(signup){
  passwordInput.addEventListener("input",updatePasswordFeedback);
  confirmInput.addEventListener("input",updatePasswordMatch);
 }
 document.querySelector("#authform").onsubmit=async e=>{
  e.preventDefault();
  const m=document.querySelector("#formmsg"),button=e.currentTarget.querySelector(".auth-submit");
  if(!sb){m.className="error";m.textContent="Supabase configuration is missing.";return}
  const username=signup?document.querySelector("#displayname").value.trim():"",email=document.querySelector("#email").value.trim(),password=passwordInput.value;
  if(signup&&!validName(username)){m.className="error";m.textContent="Display name must be 3–20 characters and use only letters, numbers or underscores.";return}
  if(signup&&!passwordIsStrong(password)){m.className="error";m.textContent="Please meet all five password requirements before creating your account.";return}
  if(signup&&password!==confirmInput.value){m.className="error";m.textContent="Your passwords do not match. Please check both fields.";confirmInput.focus();return}
  button.disabled=true;button.textContent=signup?"Sending verification code…":"Checking login…";
  if(signup){
   const captchaToken=await requestTurnstileToken("signup","Create your ROW.GG account","Complete the security check before registering.");
   if(!captchaToken){button.disabled=false;button.textContent="Create account";return}
   const {data,error}=await sb.auth.signUp({email,password,options:{data:{username},captchaToken}});
   if(error){m.className="error";m.textContent=error.message;button.disabled=false;button.textContent="Create account";return}
   if(data.session){
    await sb.auth.signOut();
    m.className="error";
    m.textContent="Email confirmation is disabled in Supabase. Enable email confirmations in Authentication settings so every new account must enter its 6-digit code.";
    button.disabled=false;button.textContent="Create account";return;
   }
   showSignupVerification(email,username);
  }else{
   const silentCaptchaToken=await requestSilentTurnstileToken("login");
   if(!silentCaptchaToken){m.className="error";m.textContent="The security check could not be completed. Please try again.";button.disabled=false;button.textContent="Log in";return}
   let {data,error}=await sb.functions.invoke("rowgg-security",{body:{action:"login_start",email,password,captcha_token:silentCaptchaToken}});
   if(data?.captcha_required){
    const captchaToken=await requestTurnstileToken("login","Secure login","Complete the additional security check after repeated sign-in attempts.");
    if(!captchaToken){button.disabled=false;button.textContent="Log in";return}
    ({data,error}=await sb.functions.invoke("rowgg-security",{body:{action:"login_start",email,password,captcha_token:captchaToken,explicit_captcha:true}}));
   }
   if(error||!data?.challenge_id){m.className="error";m.textContent=data?.error||error?.message||"Could not start email verification. Please try again.";button.disabled=false;button.textContent="Log in";return}
   showLoginVerification(email,data.challenge_id);
  }
 };
 revealElements();
}

function showLoginVerification(email,initialChallengeId){
 const requestedNext = new URLSearchParams(location.search).get("next");
 const nextQuery = requestedNext ? `?next=${encodeURIComponent(requestedNext)}` : "";
 let challengeId=initialChallengeId;
 app.innerHTML=`<section class="authwrap"><div class="auth reveal is-visible"><div class="auth-mark">R</div><div class="eyebrow">ROW.GG EMAIL SECURITY</div><h1>Verify your <span class="gradient">login.</span></h1><p>We sent a 6-digit verification code to <strong>${esc(email)}</strong>. Enter it to finish signing in.</p><form id="login-otp-form"><div class="field"><label for="login-otp">VERIFICATION CODE</label><input id="login-otp" type="text" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" minlength="6" placeholder="000000" required></div><button class="btn auth-submit" type="submit">Verify and log in</button><div id="login-otp-message" aria-live="polite"></div></form><p class="auth-switch"><button class="text-link" id="login-resend-otp" type="button">Resend code</button> · <a href="/log-in${nextQuery}">Cancel</a></p></div></section>`;
 const form=document.querySelector("#login-otp-form"),input=document.querySelector("#login-otp"),message=document.querySelector("#login-otp-message"),verifyButton=form.querySelector("button"),resendButton=document.querySelector("#login-resend-otp");
 input.focus();input.addEventListener("input",()=>{input.value=input.value.replace(/\D/g,"").slice(0,6)});
 form.onsubmit=async e=>{
  e.preventDefault();
  const code=input.value.trim();
  if(!/^\d{6}$/.test(code)){message.className="error";message.textContent="Enter the 6-digit code from your email.";return}
  verifyButton.disabled=true;verifyButton.textContent="Verifying…";message.textContent="";
  const {data,error}=await sb.functions.invoke("rowgg-security",{body:{action:"login_verify",challenge_id:challengeId,code}});
  if(error||!data?.access_token||!data?.refresh_token){message.className="error";message.textContent=data?.error||error?.message||"Verification failed. Please request a new code.";verifyButton.disabled=false;verifyButton.textContent="Verify and log in";return}
  const {error:sessionError}=await sb.auth.setSession({access_token:data.access_token,refresh_token:data.refresh_token});
  if(sessionError){message.className="error";message.textContent=sessionError.message;verifyButton.disabled=false;verifyButton.textContent="Verify and log in";return}
  await refresh();toast("Email verified. Welcome back, "+displayName()+"!");go(getLoginDestination());
 };
 let resendAttempts=0;
 resendButton.onclick=async()=>{
  resendButton.disabled=true;resendButton.textContent="Sending…";message.textContent="";
  let {data,error}=await sb.functions.invoke("rowgg-security",{body:{action:"login_resend",challenge_id:challengeId}});
  if(data?.captcha_required){
   const captchaToken=await requestTurnstileToken("otp_resend","Resend login code","Complete the security check before requesting another login code.");
   if(!captchaToken){resendButton.disabled=false;resendButton.textContent="Resend code";return}
   ({data,error}=await sb.functions.invoke("rowgg-security",{body:{action:"login_resend",challenge_id:challengeId,captcha_token:captchaToken}}));
  }
  if(error||!data?.challenge_id){message.className="error";message.textContent=data?.error||error?.message||"Could not resend the code.";resendButton.disabled=false;resendButton.textContent="Resend code";return}
  resendAttempts++;
  challengeId=data.challenge_id;input.value="";message.className="message";message.textContent="A new verification code has been sent.";
  resendButton.textContent="Resend code";setTimeout(()=>{resendButton.disabled=false},30000);
 };
}
function showSignupVerification(email,username){
 let resendAttempts=0;
 const requestedNext = new URLSearchParams(location.search).get("next");
 const nextQuery = requestedNext ? `?next=${encodeURIComponent(requestedNext)}` : "";
 app.innerHTML=`<section class="authwrap"><div class="auth reveal is-visible"><div class="auth-mark">R</div><div class="eyebrow">ROW.GG EMAIL SECURITY</div><h1>Check your <span class="gradient">inbox.</span></h1><p>We sent a 6-digit verification code to <strong>${esc(email)}</strong>. Enter it below to finish creating your account.</p><form id="otpform"><div class="field"><label for="signup-otp">VERIFICATION CODE</label><input id="signup-otp" type="text" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" minlength="6" placeholder="000000" required></div><button class="btn auth-submit" type="submit">Verify email</button><div id="otpmsg" aria-live="polite"></div></form><p class="auth-switch"><button class="text-link" id="resend-otp" type="button">Resend code</button> · <a href="/sign-up${nextQuery}">Start over</a></p></div></section>`;
 const form=document.querySelector("#otpform"),input=document.querySelector("#signup-otp"),message=document.querySelector("#otpmsg"),verifyButton=form.querySelector("button"),resendButton=document.querySelector("#resend-otp");
 input.focus();input.addEventListener("input",()=>{input.value=input.value.replace(/\D/g,"").slice(0,6)});
 form.onsubmit=async e=>{
  e.preventDefault();const token=input.value.trim();
  if(!/^\d{6}$/.test(token)){message.className="error";message.textContent="Enter the 6-digit code from your email.";return}
  verifyButton.disabled=true;verifyButton.textContent="Verifying…";message.textContent="";
  const {error}=await sb.auth.verifyOtp({email,token,type:"signup"});
  if(error){message.className="error";message.textContent=error.message;verifyButton.disabled=false;verifyButton.textContent="Verify email";return}
  await refresh();toast("Email verified. Welcome to ROW.GG, "+username+"!");go(getLoginDestination());
 };
 resendButton.onclick=async()=>{
  resendButton.disabled=true;resendButton.textContent="Sending…";message.textContent="";
  let {data,error}=await sb.functions.invoke("rowgg-security",{body:{action:"signup_resend",email}});
  if(data?.captcha_required){
   const captchaToken=await requestTurnstileToken("otp_resend","Resend email verification","Complete the security check before requesting another verification email.");
   if(!captchaToken){resendButton.disabled=false;resendButton.textContent="Resend code";return}
   ({data,error}=await sb.functions.invoke("rowgg-security",{body:{action:"signup_resend",email,captcha_token:captchaToken}}));
  }
  if(error||!data?.success){message.className="error";message.textContent=data?.error||error?.message||"Could not resend the verification email.";resendButton.disabled=false;resendButton.textContent="Resend code";return}
  resendAttempts++;
  message.className="message";message.textContent="A new verification code has been sent.";
  resendButton.textContent="Resend code";setTimeout(()=>{resendButton.disabled=false},30000);
 };
}
function revealElements(){
 const els=document.querySelectorAll(".reveal:not(.is-visible)");
 if(!("IntersectionObserver"in window)){els.forEach(x=>x.classList.add("is-visible"));return}
 if(!revealObserver){
  revealObserver=new IntersectionObserver(entries=>{
   entries.forEach(entry=>{
    if(entry.isIntersecting){
     entry.target.classList.add("is-visible");
     revealObserver.unobserve(entry.target);
    }
   });
  },{threshold:.08,rootMargin:"0px 0px 80px 0px"});
 }else{
  revealObserver.disconnect();
 }
 els.forEach(el=>revealObserver.observe(el));
}
function vipPurchasePage() {
  return `
    <section class="vip-page">
      <div class="vip-card">
        <div class="vip-label">ROW.GG EXCLUSIVE</div>
        <div class="vip-icon">♛</div>
        <h1>VIP <span>MEMBERSHIP</span></h1>
        <p class="vip-description">
          Upgrade your ROW.GG experience with exclusive VIP status.
        </p>
        <div class="vip-benefits">
          <div>✦ Exclusive VIP badge</div>
          <div>✦ Special recognition in chat</div>
          <div>✦ VIP member status</div>
          <div>✦ Support the ROW.GG community</div>
        </div>
        <div class="vip-price">
          <span>VIP ACCESS</span>
          <strong>Coming Soon</strong>
        </div>
        <button class="vip-buy-button" id="vip-buy">
          Buy Now <span>↗</span>
        </button>
        <div class="vip-footer">Secure payment will be available soon.</div>
      </div>
    </section>
  `;
}

function showPaymentNotice() {
  document.querySelector("#payment-notice")?.remove();

  const notice = document.createElement("div");
  notice.id = "payment-notice";
  notice.textContent = "Payment are currently not available";
  document.body.appendChild(notice);

  requestAnimationFrame(() => notice.classList.add("show"));

  setTimeout(() => {
    notice.classList.remove("show");
    setTimeout(() => notice.remove(), 300);
  }, 3000);
}
async function startSettingsVerification(operation,value){
 if(!sb||!user){toast("Please sign in again.");return}
 let {data,error}=await sb.functions.invoke("rowgg-security",{body:{action:"settings_start",operation,value}});
 if(data?.captcha_required){
  const captchaToken=await requestTurnstileToken("account_settings","Protect your account change","Complete the security check before we send your email verification code.");
  if(!captchaToken)return;
  ({data,error}=await sb.functions.invoke("rowgg-security",{body:{action:"settings_start",operation,value,captcha_token:captchaToken}}));
 }
 if(error||!data?.challenge_id){toast(data?.error||error?.message||"Could not send a verification code.");return}
 showSettingsVerification(operation,value,data.challenge_id,data.email||user.email);
}
function showSettingsVerification(operation,value,challengeId,email){
 document.querySelector("#account-verify-modal")?.remove();
 const modal=document.createElement("div");modal.id="account-verify-modal";modal.className="account-verify-overlay";
 modal.innerHTML=`<div class="account-verify-dialog" role="dialog" aria-modal="true" aria-labelledby="account-verify-title"><div class="eyebrow">ROW.GG ACCOUNT SECURITY</div><h2 id="account-verify-title">Verify this change</h2><p>A 6-digit code was sent to <strong>${esc(email)}</strong>. Your ${operation==="username"?"username":"password"} will only change after verification.</p><form id="account-verify-form"><label for="account-verify-code">VERIFICATION CODE</label><input id="account-verify-code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="000000" required><div id="account-verify-message" aria-live="polite"></div><button class="btn auth-submit" type="submit">Verify and save</button></form><div class="account-verify-actions"><button type="button" id="account-verify-resend">Resend code</button><button type="button" id="account-verify-cancel">Cancel</button></div></div></div>`;
 document.body.appendChild(modal);
 const form=modal.querySelector("#account-verify-form"),input=modal.querySelector("#account-verify-code"),message=modal.querySelector("#account-verify-message"),submit=form.querySelector("button"),resend=modal.querySelector("#account-verify-resend");
 input.focus();input.addEventListener("input",()=>{input.value=input.value.replace(/\D/g,"").slice(0,6)});
 modal.querySelector("#account-verify-cancel").onclick=()=>modal.remove();
 form.onsubmit=async e=>{
  e.preventDefault();const code=input.value.trim();
  if(!/^\d{6}$/.test(code)){message.className="error";message.textContent="Enter the 6-digit code.";return}
  submit.disabled=true;submit.textContent="Verifying…";message.textContent="";
  const {data,error}=await sb.functions.invoke("rowgg-security",{body:{action:"settings_verify",operation,challenge_id:challengeId,code,value}});
  if(error||!data?.success){message.className="error";message.textContent=data?.error||error?.message||"Could not verify this change.";submit.disabled=false;submit.textContent="Verify and save";return}
  modal.remove();await loadProfile();navRender();toast(operation==="username"?"Username updated.":"Password updated.");settingsPage();
 };
 resend.onclick=async()=>{
  resend.disabled=true;resend.textContent="Sending…";
  let {data,error}=await sb.functions.invoke("rowgg-security",{body:{action:"settings_resend",challenge_id:challengeId}});
  if(data?.captcha_required){
   const captchaToken=await requestTurnstileToken("otp_resend","Resend account verification","Complete the security check before requesting another verification code.");
   if(!captchaToken){resend.disabled=false;resend.textContent="Resend code";return}
   ({data,error}=await sb.functions.invoke("rowgg-security",{body:{action:"settings_resend",challenge_id:challengeId,captcha_token:captchaToken}}));
  }
  if(error||!data?.challenge_id){message.className="error";message.textContent=data?.error||error?.message||"Could not resend code.";resend.disabled=false;resend.textContent="Resend code";return}
  challengeId=data.challenge_id;message.className="message";message.textContent="A new code has been sent.";resend.textContent="Resend code";setTimeout(()=>{resend.disabled=false},30000);
 };
}
function showRobloxDisconnectModal(){
 if(document.querySelector("#roblox-disconnect-modal"))return;
 const modal=document.createElement("div");
 modal.id="roblox-disconnect-modal";
 modal.innerHTML=`
  <div class="logout-dialog" role="dialog" aria-modal="true" aria-labelledby="roblox-disconnect-title">
   <h2 id="roblox-disconnect-title">Disconnect Roblox</h2>
   <div class="logout-divider"></div>
   <p>Are you sure you want to disconnect your Roblox account from ROW.GG?</p>
   <div class="logout-actions">
    <button type="button" class="logout-cancel">Cancel</button>
    <button type="button" class="logout-confirm">Disconnect</button>
   </div>
  </div>`;
 document.body.appendChild(modal);
 const close=()=>modal.remove();
 modal.querySelector(".logout-cancel").onclick=close;
 modal.addEventListener("click",e=>{if(e.target===modal)close()});
 modal.querySelector(".logout-confirm").onclick=async()=>{
  const button=modal.querySelector(".logout-confirm");
  button.disabled=true;button.textContent="Disconnecting…";
  const {data,error}=await sb.functions.invoke("roblox-profile-verify",{body:{action:"unlink"}});
  if(error||!data?.success){
   button.disabled=false;button.textContent="Disconnect";
   const message=data?.error||error?.message||"Could not disconnect Roblox. Please try again.";
   let notice=modal.querySelector(".roblox-disconnect-error");
   if(!notice){notice=document.createElement("p");notice.className="roblox-disconnect-error";modal.querySelector(".logout-dialog")?.appendChild(notice)}
   notice.textContent=message;return;
  }
  close();await loadProfile();navRender();toast("Roblox account disconnected.");settingsPage();
 };
 modal.querySelector(".logout-cancel").focus();
}

const TURNSTILE_SITE_KEY = C.turnstileSiteKey || "";
function requestTurnstileToken(action, title, description) {
 return new Promise(async resolve => {
  if (!TURNSTILE_SITE_KEY) { toast("CAPTCHA is not configured. Please contact support."); resolve(null); return; }
  const overlay=document.createElement("div");
  overlay.className="turnstile-overlay";
  overlay.innerHTML='<section class="turnstile-dialog" role="dialog" aria-modal="true" aria-labelledby="turnstile-title"><button type="button" class="turnstile-close" aria-label="Close">×</button><div class="eyebrow">ROW.GG / SECURITY CHECK</div><h2 id="turnstile-title"></h2><p class="turnstile-description"></p><div class="turnstile-widget"></div><div class="turnstile-message" aria-live="polite">Complete the security check to continue.</div></section>';
  document.body.appendChild(overlay);
  overlay.querySelector("#turnstile-title").textContent=title||"Verify it's you.";
  overlay.querySelector(".turnstile-description").textContent=description||"Complete this quick security check to continue.";
  let settled=false,widgetId=null;
  const finish=token=>{if(settled)return;settled=true;if(widgetId!==null&&window.turnstile){try{window.turnstile.remove(widgetId)}catch{}}overlay.remove();resolve(token||null)};
  overlay.querySelector(".turnstile-close").onclick=()=>finish(null);
  overlay.addEventListener("click",e=>{if(e.target===overlay)finish(null)});
  const render=()=>{
   if(settled)return;
   if(!window.turnstile){overlay.querySelector(".turnstile-message").textContent="CAPTCHA is temporarily unavailable. Refresh and try again.";return}
   widgetId=window.turnstile.render(overlay.querySelector(".turnstile-widget"),{
    sitekey:TURNSTILE_SITE_KEY,
    action,
    callback:token=>finish(token),
    "expired-callback":()=>{overlay.querySelector(".turnstile-message").textContent="Challenge expired. Please complete it again.";},
    "error-callback":()=>{overlay.querySelector(".turnstile-message").textContent="Could not load the security check. Please try again.";}
   });
  };
  if(window.turnstile){render();return}
  let script=document.querySelector('script[data-rowgg-turnstile]');
  if(!script){script=document.createElement("script");script.src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";script.async=true;script.defer=true;script.dataset.rowggTurnstile="true";document.head.appendChild(script)}
  script.addEventListener("load",render,{once:true});
  script.addEventListener("error",()=>{overlay.querySelector(".turnstile-message").textContent="CAPTCHA could not load. Please refresh and try again."},{once:true});
 });
}

function requestSilentTurnstileToken(action){
 return new Promise(resolve=>{
  if(!TURNSTILE_SITE_KEY){toast("CAPTCHA is not configured. Please contact support.");resolve(null);return}
  const host=document.createElement("div");
  host.setAttribute("aria-hidden","true");
  host.style.cssText="position:fixed;right:16px;bottom:16px;width:300px;height:65px;overflow:visible;z-index:2147483647";
  document.body.appendChild(host);
  let widgetId=null,settled=false,timeoutId=null;
  const finish=token=>{
   if(settled)return;settled=true;
   if(timeoutId)clearTimeout(timeoutId);
   if(widgetId!==null&&window.turnstile){try{window.turnstile.remove(widgetId)}catch{}}
   host.remove();resolve(token||null);
  };
  const render=()=>{
   if(settled)return;
   if(!window.turnstile){finish(null);return}
   try{
    widgetId=window.turnstile.render(host,{
     sitekey:TURNSTILE_SITE_KEY,action,appearance:"interaction-only",execution:"execute",
     callback:token=>finish(token),
     "expired-callback":()=>finish(null),
     "error-callback":()=>finish(null)
    });
    window.turnstile.execute(widgetId);
   }catch{finish(null)}
  };
  if(window.turnstile){render();return}
  let script=document.querySelector('script[data-rowgg-turnstile]');
  if(!script){script=document.createElement("script");script.src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";script.async=true;script.defer=true;script.dataset.rowggTurnstile="true";document.head.appendChild(script)}
  script.addEventListener("load",render,{once:true});
  script.addEventListener("error",()=>finish(null),{once:true});
  timeoutId=setTimeout(()=>finish(null),30000);
 });
}

async function showRobloxConnectModal(){
 if(!sb||!user){toast("Please log in first.");return}
 let captchaToken=null;
 const overlay=document.createElement("div");
 overlay.className="roblox-connect-overlay";
 overlay.innerHTML=`<section class="roblox-connect-dialog" role="dialog" aria-modal="true" aria-labelledby="roblox-connect-title">
  <button type="button" class="roblox-connect-close" aria-label="Close">×</button>
  <div class="eyebrow">ROW.GG / CONNECT ACCOUNT</div><h2 id="roblox-connect-title">Connect Roblox.</h2>
  <p>Enter your Roblox username. We'll give you a temporary code to place in your Roblox profile description.</p>
  <form id="roblox-username-form"><label for="roblox-username-input">ROBLOX USERNAME</label><input id="roblox-username-input" name="username" maxlength="20" autocomplete="off" placeholder="Your Roblox username" required><button class="btn auth-submit" type="submit">Continue</button><div class="roblox-connect-message" aria-live="polite"></div></form>
  <small>Never enter your Roblox password or share account cookies.</small>
 </section>`;
 document.body.appendChild(overlay);
 const close=()=>overlay.remove();
 overlay.querySelector(".roblox-connect-close").onclick=close;
 overlay.addEventListener("click",e=>{if(e.target===overlay)close()});
 overlay.querySelector("#roblox-username-input").focus();
 overlay.querySelector("#roblox-username-form").onsubmit=async e=>{
  e.preventDefault();
  const form=e.currentTarget,button=form.querySelector("button"),message=form.querySelector(".roblox-connect-message");
  const username=form.querySelector("input").value.trim().replace(/^@/,"");
  if(!/^[A-Za-z0-9_]{3,20}$/.test(username)){message.textContent="Enter a valid Roblox username.";return}
  button.disabled=true;button.textContent="Looking up account…";message.textContent="";
  const {data,error}=await sb.functions.invoke("roblox-profile-verify",{body:{action:"start",username}});
  if(error||!data?.success){message.textContent=data?.error||error?.message||"Could not start verification.";button.disabled=false;button.textContent="Continue";return}
  overlay.querySelector(".roblox-connect-dialog").innerHTML=`<button type="button" class="roblox-connect-close" aria-label="Close">×</button>
   <div class="roblox-verify-profile">
    <img class="roblox-verify-avatar" src="${esc(data.avatar_url||"")}" alt="${esc(data.username)} Roblox profile picture" ${data.avatar_url?"":"hidden"}>
    <div class="eyebrow">ONE-TIME PROFILE CHECK</div>
    <h2 id="roblox-connect-title">Verify it's you.</h2>
    <p>Open your Roblox profile for <strong>@${esc(data.username)}</strong>, edit the About/description field, and paste this exact code:</p>
   </div>
   <div class="roblox-verification-code" id="roblox-verification-code">${esc(data.verification_code)}</div>
   <button type="button" class="roblox-copy-code" id="roblox-copy-code">Copy code</button>
   <ol class="roblox-connect-steps"><li>Open your Roblox profile in a new tab.</li><li>Edit your profile description and add the code above.</li><li>Save your profile, return here, then press Verify.</li></ol>
   <a class="roblox-profile-link" href="${esc(data.profile_url)}" target="_blank" rel="noopener noreferrer">Open Roblox profile ↗</a>
   <p class="roblox-expiry">This code expires in 10 minutes. You can remove it from your description after verification.</p>
   <button class="btn auth-submit" id="roblox-verify-now" type="button">I've updated my description — Verify</button>
   <div class="roblox-connect-message" id="roblox-verify-message" aria-live="polite"></div>`;
  overlay.querySelector(".roblox-connect-close").onclick=close;
  overlay.querySelector("#roblox-copy-code").onclick=async()=>{
   try{await navigator.clipboard.writeText(data.verification_code);overlay.querySelector("#roblox-copy-code").textContent="Copied!"}
   catch{overlay.querySelector("#roblox-copy-code").textContent="Select and copy the code above"}
  };
  overlay.querySelector("#roblox-verify-now").onclick=async()=>{
   const verifyButton=overlay.querySelector("#roblox-verify-now"),verifyMessage=overlay.querySelector("#roblox-verify-message");
   verifyButton.disabled=true;verifyButton.textContent="Checking Roblox profile…";verifyMessage.textContent="";
   let result=await sb.functions.invoke("roblox-profile-verify",{body:{action:"verify",challenge_id:data.challenge_id}});
   if(result.data?.captcha_required){
    const verifyCaptcha=await requestTurnstileToken("roblox_verify","Verify your Roblox profile","Complete the security check before another verification attempt.");
    if(!verifyCaptcha){verifyButton.disabled=false;verifyButton.textContent="I've updated my description — Verify";return}
    result=await sb.functions.invoke("roblox-profile-verify",{body:{action:"verify",challenge_id:data.challenge_id,captcha_token:verifyCaptcha}});
   }
   if(result.error||!result.data?.success){
    let friendlyError=result.data?.error||"";
    if(!friendlyError&&result.error?.context){
     try{const response=result.error.context.clone?result.error.context.clone():result.error.context;const payload=await response.json();friendlyError=payload?.error||payload?.message||"";}catch{}
    }
    verifyMessage.textContent=friendlyError||"We couldn't verify your Roblox profile right now. Make sure the code is saved in your About section, then try again.";
    verifyButton.disabled=false;verifyButton.textContent="I've updated my description — Verify";return
   }
   close();await loadProfile();navRender();toast("Roblox account verified and connected!");settingsPage();
  };
 };
}
function showDiscordDisconnectModal(){
 if(document.querySelector("#discord-disconnect-modal"))return;
 const modal=document.createElement("div");
 modal.id="discord-disconnect-modal";
 modal.innerHTML=`
  <div class="logout-dialog" role="dialog" aria-modal="true" aria-labelledby="discord-disconnect-title">
   <h2 id="discord-disconnect-title">Disconnect Discord</h2>
   <div class="logout-divider"></div>
   <p>Are you sure you want to disconnect your Discord account from ROW.GG?</p>
   <div class="logout-actions">
    <button type="button" class="logout-cancel">Cancel</button>
    <button type="button" class="logout-confirm">Disconnect</button>
   </div>
  </div>`;
 document.body.appendChild(modal);
 const close=()=>modal.remove();
 modal.querySelector(".logout-cancel").onclick=close;
 modal.addEventListener("click",e=>{if(e.target===modal)close()});
 modal.querySelector(".logout-confirm").onclick=async()=>{
  const button=modal.querySelector(".logout-confirm");
  button.disabled=true;button.textContent="Disconnecting…";
  const {data,error}=await sb.functions.invoke("discord-oauth",{body:{action:"disconnect"}});
  if(error||!data?.success){
   button.disabled=false;button.textContent="Disconnect";
   const message=data?.error||error?.message||"Could not disconnect Discord. Please try again.";
   let notice=modal.querySelector(".discord-disconnect-error");
   if(!notice){notice=document.createElement("p");notice.className="discord-disconnect-error";modal.querySelector(".logout-dialog")?.appendChild(notice)}
   notice.textContent=message;return;
  }
  close();await loadProfile();navRender();toast("Discord account disconnected.");settingsPage();
 };
 modal.querySelector(".logout-cancel").focus();
}
function settingsPage(){
 if(!user){app.innerHTML='<section class="settings-shell"><div class="settings-card"><h1>Sign in required</h1><p>Log in to manage your ROW.GG account settings.</p><a class="btn" href="/log-in">Log in</a></div></section>';return}
 const robloxName=profile?.roblox_username||"Not linked";
 const linked=!!(profile?.roblox_user_id&&profile?.roblox_username);
 const discordName=profile?.discord_username||"Not connected";
 const discordLinked=!!(profile?.discord_user_id&&profile?.discord_username);
 app.innerHTML=`<section class="settings-shell"><div class="settings-heading"><div class="eyebrow">YOUR ACCOUNT</div><h1>Account <span class="gradient">settings.</span></h1><p>Manage your ROW.GG profile and account security.</p></div>
 <div class="settings-card"><div class="settings-section-title">Profile</div>
 <div class="settings-row"><div><b>Username</b><span id="settings-current-name">${esc(displayName())}</span></div><button class="settings-edit" id="edit-username">Edit</button></div>
 <div class="settings-row"><div><b>Email</b><span>${esc(user.email||"Not available")}</span></div><span class="settings-status">Account email</span></div>
 <div class="settings-row"><div><b>Password</b><span>••••••••</span></div><button class="settings-edit" id="edit-password">Change</button></div></div>
 <div class="settings-card"><div class="settings-section-title">Connected accounts</div>
 <div class="settings-row roblox-settings-row"><div class="roblox-setting-info"><span class="roblox-mark">${profile?.roblox_avatar_url?`<img src="${esc(profile.roblox_avatar_url)}" alt="Roblox profile picture">`:"R"}</span><div><b>Roblox account</b><span id="roblox-account-status">${linked?`@${esc(robloxName)}`:"Not linked"}</span><small>${linked?"Your Roblox profile is verified and connected.":"Connect Roblox to verify ownership using a temporary profile-description code."}</small></div></div><button class="settings-edit" id="edit-roblox">${linked?"Disconnect":"Connect"}</button></div>
 <p class="settings-help">ROW.GG checks the public Roblox profile description. Never share your Roblox password or account cookies.</p>
 <div class="settings-row discord-settings-row"><div class="discord-setting-info"><span class="discord-mark">${profile?.discord_avatar_url?`<img src="${esc(profile.discord_avatar_url)}" alt="Discord profile picture">`:"D"}</span><div><b>Discord account</b><span id="discord-account-status">${discordLinked?`@${esc(discordName)}`:"Not connected"}</span><small>${discordLinked?"Your Discord account is connected to ROW.GG.":"Optional. Connect your Discord account if you want."}</small></div></div><button class="settings-edit" id="edit-discord">${discordLinked?"Disconnect":"Connect"}</button></div>
 </div>
 <div class="settings-card"><div class="settings-section-title">Preferences</div>
 <div class="settings-row"><div><b>Language</b><span>English</span></div><span class="settings-status">More languages coming later</span></div>
 <div class="settings-row"><div><b>Appearance</b><span>Dark theme</span></div><span class="settings-status">Default</span></div></div><div id="settings-message" class="settings-message" aria-live="polite"></div></section>`;
 document.querySelector("#edit-username").onclick=()=>{
  const current=profile?.username||"",row=document.querySelector("#settings-current-name");
  row.innerHTML=`<input class="settings-inline-input" id="new-username" value="${esc(current)}" minlength="3" maxlength="20" autocomplete="username"><button class="settings-save" id="save-username">Save</button><button class="settings-cancel" id="cancel-username">Cancel</button>`;
  document.querySelector("#cancel-username").onclick=()=>settingsPage();
  document.querySelector("#save-username").onclick=async()=>{
   const value=document.querySelector("#new-username").value.trim();
   if(!validName(value)){toast("Use 3–20 letters, numbers or underscores.");return}
   await startSettingsVerification("username",value);
  };
 };
 document.querySelector("#edit-password").onclick=()=>{
  const msg=document.querySelector("#settings-message");
  msg.innerHTML='<div class="settings-inline-form"><label for="new-password">New password</label><input id="new-password" type="password" minlength="8" autocomplete="new-password" placeholder="At least 8 characters"><button class="settings-save" id="save-password">Continue</button></div>';
  document.querySelector("#save-password").onclick=async()=>{
   const value=document.querySelector("#new-password").value;
   if(value.length<8){toast("Password must be at least 8 characters.");return}
   await startSettingsVerification("password",value);
  };
 };
 document.querySelector("#edit-roblox").onclick=()=>{
  if(linked){showRobloxDisconnectModal();return}
  showRobloxConnectModal();
 };
 document.querySelector("#edit-discord").onclick=async()=>{
  if(discordLinked){showDiscordDisconnectModal();return}
  const button=document.querySelector("#edit-discord");
  button.disabled=true;button.textContent="Connecting…";
  let result=await sb.functions.invoke("discord-oauth",{body:{action:"start"}});
  if(result.data?.captcha_required){
   const captchaToken=await requestTurnstileToken("discord_link","Secure Discord linking","Complete the security check before continuing with Discord authorization.");
   if(!captchaToken){button.disabled=false;button.textContent="Connect";return}
   result=await sb.functions.invoke("discord-oauth",{body:{action:"start",captcha_token:captchaToken}});
  }
  if(result.error||!result.data?.authorization_url){toast(result.data?.error||result.error?.message||"Could not start Discord authorization.");button.disabled=false;button.textContent="Connect";return}
  location.assign(result.data.authorization_url);
 };
}
async function handleRobloxReturn(){
 const params=new URLSearchParams(location.search);
 const result=params.get("roblox");
 if(!result)return;
 history.replaceState({}, "", "/account/settings");
 if(result==="success"){
  await loadProfile();navRender();toast("Roblox account verified and connected!");
 }else{
  toast(params.get("reason")==="already_linked"?"That Roblox account is already linked to another ROW.GG account.":"Roblox verification was cancelled or failed.");
 }
}
async function handleDiscordReturn(){
 const params=new URLSearchParams(location.search);
 const result=params.get("discord");
 if(!result)return;
 history.replaceState({}, "", "/account/settings");
 if(result==="success"){
  await loadProfile();navRender();toast("Discord account connected successfully!");settingsPage();
 }else if(result==="cancelled"){
  toast("Discord connection was cancelled.");
 }else{
  const reason=params.get("reason");
  toast(reason==="already_linked"?"That Discord account is already connected to another ROW.GG account.":"Discord connection failed. Please try again.");
 }
}

function arcadeShopPage(){
 const tabs='<div class="arcade-tabs"><a href="/Quests/roclips">ROCLIPS Quests</a><a class="active" href="/Quests/shop">Shop</a></div>';
 return '<section class="catalog minigames-page offers-page"><div class="arcade-page-top">'+tabs+'</div><div class="offers-intro"><div><div class="eyebrow">ROW.GG / SHOP</div><h1>Shopable products<br><span class="gradient">are coming soon.</span></h1><p>We are preparing the ROW.GG shop. Products will appear here when the shop is ready.</p></div><div class="offers-hero-art"><div class="offers-orbit"></div><div class="offers-hero-core">✦</div></div></div></section>';
}

async function renderPublicAnnouncement(){
 if(!sb||!app)return;
 const existing=document.querySelector("#rowgg-announcement-banner");
 if(existing)existing.remove();
 const {data,error}=await sb.from("rowgg_announcements").select("id,title,message,starts_at,ends_at")
  .order("starts_at",{ascending:false}).limit(1);
 if(error||!data?.length)return;
 const item=data[0],now=Date.now();
 if(new Date(item.starts_at).getTime()>now||new Date(item.ends_at).getTime()<=now)return;
 const banner=document.createElement("aside");banner.id="rowgg-announcement-banner";banner.setAttribute("aria-label","ROW.GG announcement");
 const copy=document.createElement("div");copy.className="announcement-copy";
 const title=document.createElement("strong");title.textContent=item.title;
 const message=document.createElement("p");message.textContent=item.message;
 const close=document.createElement("button");close.type="button";close.setAttribute("aria-label","Dismiss announcement");close.textContent="×";
 close.onclick=()=>banner.remove();
 copy.append(title,message);banner.append(copy,close);app.prepend(banner);
}

function downloadsPage(){
 return `<section class="catalog downloads-page"><div class="eyebrow"><span class="pulse-dot"></span> ROW.GG / DOWNLOAD CENTER</div><h1>Your downloads,<br><span class="gradient">all in one place.</span></h1><p class="downloads-lead">The ROW.GG download flow is being prepared. Product-specific access and verified quest completion will be enabled after the quest provider is connected.</p><div class="downloads-panel"><div class="downloads-panel-icon">◈</div><div><span class="eyebrow">QUEST LINK</span><h2>Coming soon</h2><p>Quest verification is not active yet. No visit, click or YouTube action will count as a completed quest.</p><span class="downloads-status">NOT CONFIGURED</span></div></div><div class="downloads-panel downloads-panel-muted"><div class="downloads-panel-icon">↓</div><div><span class="eyebrow">SECURE CLAIM</span><h2>Downloads are not unlocked yet</h2><p>Claim buttons will become available only after ROW.GG can verify a completed quest on the server.</p></div></div><a class="btn ghost" href="/products">Back to Products</a></section>`;
}

async function render() {
  const p = location.pathname.replace(/\/+$/, "") || "/";
  const lower = p.toLowerCase();
  const rootCatalog = lower === "/products" || lower.startsWith("/products/");
  const robloxCatalog = lower === "/roblox/products" || lower.startsWith("/roblox/products/");
  const detailPage = lower.startsWith("/products/") || lower.startsWith("/roblox/products/");
  const protectedRoute =
    lower === "/command-panel" || lower.startsWith("/command-panel/") ||
    rootCatalog ||
    robloxCatalog ||
    lower === "/downloads" ||
    lower === "/free-fire/products" ||
    lower === "/minigames" ||
    lower.startsWith("/minigames/") ||
    lower === "/quests" ||
    lower.startsWith("/quests/") ||
    ["/faq", "/terms", "/privacy", "/purchase/vip"].includes(lower);

  if (protectedRoute && !user) {
    requireLogin(location.pathname + location.search + location.hash);
    return;
  }
  if (user && (lower === "/log-in" || lower === "/sign-up")) {
    location.replace(getLoginDestination());
    return;
  }

  if(user && lower!=="/log-in" && lower!=="/sign-up"){
    void recordWebQuestEvent("website_visit");
    void recordWebQuestEvent("page_visit",lower);
  }

  if (lower === "/command-panel" || lower.startsWith("/command-panel/")) {
    const role=panelRole(user);
    const slug=lower.slice("/command-panel".length).replace(/^\//,"");
    app.innerHTML=role ? panelPage(role,slug) : '<section class="cp-shell"><h1>Page not available</h1><a href="/">Back to Home</a></section>';
    if(role && slug==="users") await initPanelUsers();
    if(role && slug==="quests") await initPanelQuests();
    if(role && slug==="products") await initPanelProducts();
    if(role && slug==="roles") await initPanelRoles();
    if(role && slug==="logs") await initPanelLogs();
    if(role && slug==="commands") await initPanelCommands();
    if(role && slug==="ai") window.initRowAIAdmin?.();
  } else if (lower === "/downloads") {
    app.innerHTML = downloadsPage();
  } else if (p === "/") {
    app.innerHTML = home();
  } else if (lower === "/products") {
    await catalog("/products", products, "Explore <span class='gradient'>all apps.</span>", "Browse every application available across ROW.GG games.");
  } else if (lower === "/roblox/products") {
    await catalog("/Roblox/products", robloxProducts, "Roblox <span class='gradient'>applications.</span>", "Explore applications for the Roblox community.");
  } else if (lower === "/free-fire/products") {
    app.innerHTML = '<section class="catalog empty-catalog"><div class="eyebrow">Free Fire collection</div><h1>Free Fire <span class="gradient">applications.</span></h1><div class="game-empty-state">Sorry, there are no applications available.</div></section>';
  } else if (detailPage) {
    await detail(p.split("/").pop(), robloxCatalog ? "/Roblox/products" : "/products", robloxCatalog ? robloxProducts : products);
  } else if (lower === "/quests" || lower === "/quests/roclips") {
    app.innerHTML = roclipsQuestsPage();
    initRoclipsQuests();
  } else if (lower === "/quests/shop") {
    app.innerHTML = arcadeShopPage();
  } else if (lower === "/minigames" || lower === "/minigames/quests") {
    history.replaceState({}, "", "/Quests/roclips");
    app.innerHTML = roclipsQuestsPage();
    initRoclipsQuests();
  } else if (lower === "/minigames/shop") {
    history.replaceState({}, "", "/Quests/shop");
    app.innerHTML = arcadeShopPage();
  } else if (lower === "/privacy") {
    policyPage("privacy");
  } else if (lower === "/terms") {
    policyPage("terms");
  } else if (lower === "/faq") {
    app.innerHTML = '<section class="catalog faq-page"><div class="eyebrow">Help center</div><h1>Frequently asked <span class="gradient">questions.</span></h1><article class="faq-item"><h2>What is ROW.GG?</h2><p>ROW.GG is a community website for discovering applications, reading reviews and chatting with other members.</p></article><article class="faq-item"><h2>How do I browse applications?</h2><p>Open Products to browse the application collection, or visit Quests to explore activities and earn RC.</p></article><article class="faq-item"><h2>Do I need an account?</h2><p>Sign in to access product pages, post reviews and use community features.</p></article><article class="faq-item"><h2>Why does Free Fire have no applications yet?</h2><p>The Free Fire collection is not available yet. Check back later for updates.</p></article></section>';
  } else if (lower === "/forgot-password") {
    passwordResetRequestPage();
  } else if (lower === "/reset-password") {
    passwordResetCompletePage();
  } else if (lower === "/log-in") {
    auth(false);
  } else if (lower === "/sign-up") {
    auth(true);
  } else if (lower === "/account/settings") {
    settingsPage();
  } else if (lower === "/purchase/vip") {
    app.innerHTML = vipPurchasePage();
    document.querySelector("#vip-buy").onclick = showPaymentNotice;
  } else {
    app.innerHTML = '<p>Page not found. <a href="/">Home</a></p>';
  }

  navRender();
  void renderPublicAnnouncement();
  revealElements();
}
function chatMsg(m){
 const own=m.user_id===user?.id;
 let media=null, body=m.message||"";
 if(body.startsWith("[ROWMEDIA]")){try{media=JSON.parse(body.slice(10));body=media.caption||""}catch{}}
 const safeMediaUrl=typeof media?.url==="string"&&/^https:\/\//i.test(media.url)?media.url:"";
 const mediaHtml=safeMediaUrl?`<div class="chat-media">${media.type==="video"?`<video controls preload="metadata" src="${esc(safeMediaUrl)}"></video>`:`<a href="${esc(safeMediaUrl)}" target="_blank" rel="noopener"><img loading="lazy" src="${esc(safeMediaUrl)}" alt="Chat attachment"></a>`}</div>`:"";
 return `<div class="msg ${own?"own":""}"><b>${own?"You":esc(m.display_name||"ROW.GG member")}</b>${body?`<div class="msg-text">${esc(body)}</div>`:""}${mediaHtml}</div>`;
}
const emojiCategories = {
  smileys: "😀 😃 😄 😁 😆 😅 😂 🤣 😊 😇 🙂 🙃 😉 😍 🥰 😘 😎 🤩 🥳 😭 💀 🤔 😴 😡 🤯 🥺",
  people: "👋 👍 👎 👏 🙌 🤝 🙏 💪 🫶 👀 🧑‍💻 🕺 💃",
  animals: "🐶 🐱 🐼 🦊 🐸 🐵 🦁 🐯 🐻 🐨 🐰 🐧 🦋 🐉",
  food: "🍕 🍔 🍟 🌭 🍿 🍩 🍪 🎂 🍫 🍓 🍉 🍎 🍇 ☕ 🧋",
  symbols: "❤️ 🧡 💛 💚 💙 💜 🖤 🤍 🔥 ⭐ ✨ 💯 🚀 🎮 🏆"
};

function addEmoji(emoji) {
  const input = document.querySelector("#chat-input");
  const start = input.selectionStart;
  const end = input.selectionEnd;

  input.value =
    input.value.slice(0, start) +
    emoji +
    input.value.slice(end);

  input.focus();
  input.setSelectionRange(
    start + emoji.length,
    start + emoji.length
  );
}

function renderEmojis(category = "smileys") {
  const list = document.querySelector("#emoji-list");
  if (!list) return;

  list.innerHTML = "";

  (emojiCategories[category] || emojiCategories.smileys)
    .split(" ")
    .forEach(emoji => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "emoji-option";
      button.textContent = emoji;

      button.onclick = () => {
        addEmoji(emoji);
      };

      list.appendChild(button);
    });
}

async function searchGifs(query) {
  const results = document.querySelector("#gif-results");
  const apiKey = C.giphyKey;

  if (!results) return;

  if (!apiKey || apiKey.includes("YOUR_GIPHY")) {
    results.textContent = "Add your GIPHY API key in config.js first.";
    return;
  }

  if (!query.trim()) {
    results.textContent = "Search for a GIF.";
    return;
  }

  results.textContent = "Searching GIFs...";

  try {
    const url = new URL("https://api.giphy.com/v1/gifs/search");

    url.search = new URLSearchParams({
      api_key: apiKey,
      q: query,
      limit: "18",
      rating: "g",
      lang: "en"
    });

    const response = await fetch(url);
    if (!response.ok) throw new Error("GIF search failed");

    const data = await response.json();
    results.innerHTML = "";

    if (!data.data?.length) {
      results.textContent = "No GIFs found. Try another search.";
      return;
    }

    data.data.forEach(gif => {
      const preview = gif.images?.fixed_width_small?.url;
      const original = gif.images?.original?.url;

      if (!preview || !original) return;

      const button = document.createElement("button");
      button.type = "button";
      button.className = "gif-result";

      const img = document.createElement("img");
      img.src = preview;
      img.alt = "GIF preview";
      img.loading = "lazy";

      button.appendChild(img);

      button.onclick = async () => {
        await sendChatMedia(original, "image", "GIF");
        document.querySelector("#gif-panel").hidden = true;
      };

      results.appendChild(button);
    });
  } catch (error) {
    results.textContent = "Could not load GIFs. Please try again.";
  }
}
async function sendChatMedia(url,type,caption){
 if(!sb||!user)return;
 const message="[ROWMEDIA]"+JSON.stringify({url,type,caption});
 let {data,error}=await sb.functions.invoke("rowgg-security",{body:{action:"chat_send",message}});
 if(data?.captcha_required){
  const captchaToken=await requestTurnstileToken("global_chat","Secure Global Chat","Complete the security check because unusual chat activity was detected.");
  if(!captchaToken)return;
  ({data,error}=await sb.functions.invoke("rowgg-security",{body:{action:"chat_send",message,captcha_token:captchaToken}}));
 }
 if(error||!data?.success)toast(data?.error||error?.message||"Could not send chat media.");
}
async function uploadChatFile(file){
 if(!sb||!user){toast("Log in to upload media.");return}
 let {data:check,error:checkError}=await sb.functions.invoke("rowgg-security",{body:{action:"chat_media_check"}});
 if(check?.captcha_required){
  const captchaToken=await requestTurnstileToken("chat_media","Secure chat upload","Complete the security check before uploading because unusual upload activity was detected.");
  if(!captchaToken)return;
  ({data:check,error:checkError}=await sb.functions.invoke("rowgg-security",{body:{action:"chat_media_check",captcha_token:captchaToken}}));
 }
 if(checkError||!check?.success){toast(check?.error||checkError?.message||"Could not authorize this upload.");return}
 const ext=(file.name.split(".").pop()||"bin").toLowerCase(),path=`${user.id}/${Date.now()}-${crypto.randomUUID()}.${ext}`;
 const {error:uploadError}=await sb.storage.from("chat-media").upload(path,file,{upsert:false,contentType:file.type});
 if(uploadError){toast("Upload failed: "+uploadError.message);return}
 const {data}=sb.storage.from("chat-media").getPublicUrl(path);
 await sendChatMedia(data.publicUrl,file.type.startsWith("video/")?"video":"image","");
}
async function openChat(){
 document.querySelector("#chat").classList.add("open");document.querySelector("#shade").classList.add("open");
 const note=document.querySelector("#chat-note"),form=document.querySelector("#chat-form"),list=document.querySelector("#messages");
 if(!user){note.innerHTML='<div class="guest-chat-icon">✉</div><strong>Please sign in to start a conversation</strong><span>Log in to join the ROW.GG community chat.</span><a class="guest-chat-login" href="/log-in">Log in</a>';note.classList.add("guest-only");note.style.display="flex";list.style.display="none";form.classList.remove("active");return}
 note.style.display="none";note.classList.remove("guest-only");list.style.display="block";form.classList.add("active");
 if(!sb){toast("Supabase is not configured.");return}
 if(!chatStarted){
  const {data,error}=await sb.from("chat_messages").select("id,user_id,message,created_at").order("created_at").limit(100);
  if(error){toast(error.message);return}
  const rows=data||[],names=await getNames(rows.map(x=>x.user_id));
  list.innerHTML=rows.map(x=>chatMsg({...x,display_name:names[x.user_id]})).join("");list.scrollTop=list.scrollHeight;
  if(channel)await sb.removeChannel(channel);
  channel=sb.channel("rowgg-chat").on("postgres_changes",{event:"INSERT",schema:"public",table:"chat_messages"},async payload=>{
   const names=await getNames([payload.new.user_id]);list.insertAdjacentHTML("beforeend",chatMsg({...payload.new,display_name:names[payload.new.user_id]}));list.scrollTop=list.scrollHeight;
  }).subscribe();
  chatStarted=true;
 }
 form.onsubmit=async e=>{
  e.preventDefault();const input=document.querySelector("#chat-input"),message=input.value.trim();if(!message)return;
  const send=form.querySelector(".chat-send");send.disabled=true;
  let {data,error}=await sb.functions.invoke("rowgg-security",{body:{action:"chat_send",message}});
  if(data?.captcha_required){
   const captchaToken=await requestTurnstileToken("global_chat","Secure Global Chat","Complete the security check because unusual chat activity was detected.");
   if(captchaToken)({data,error}=await sb.functions.invoke("rowgg-security",{body:{action:"chat_send",message,captcha_token:captchaToken}}));
   else{send.disabled=false;input.focus();return}
  }
  if(error||!data?.success)toast(data?.error||error?.message||"Could not send your message.");else input.value="";
  send.disabled=false;input.focus();
 };
const emojiPanel = document.querySelector("#emoji-panel");
const gifPanel = document.querySelector("#gif-panel");

renderEmojis();

document.querySelector("#emoji-toggle").onclick = () => {
  emojiPanel.hidden = !emojiPanel.hidden;
  gifPanel.hidden = true;
};

document.querySelectorAll("[data-category]").forEach(button => {
  button.onclick = () => renderEmojis(button.dataset.category);
});

document.querySelector("#gif-toggle").onclick = () => {
  gifPanel.hidden = !gifPanel.hidden;
  emojiPanel.hidden = true;
};

let gifSearchTimer;

document.querySelector("#gif-search").oninput = event => {
  clearTimeout(gifSearchTimer);

  const query = event.target.value.trim();

  gifSearchTimer = setTimeout(() => {
    searchGifs(query);
  }, 450);
};
 document.querySelector("#chat-file").onchange=async e=>{const file=e.target.files?.[0];e.target.value="";if(!file)return;if(!/^(image\/(png|jpeg|webp|gif)|video\/(mp4|webm|quicktime))$/.test(file.type)){toast("Choose a JPG, PNG, WEBP, GIF, MP4 or WEBM file.");return}if(file.size>25*1024*1024){toast("Files must be 25 MB or smaller.");return}await uploadChatFile(file)};

}
const gamesNavToggle = document.querySelector("#games-nav-toggle");
const gamesNavMenu = document.querySelector("#games-nav-menu");
const closeGamesMenu = () => {
  if (!gamesNavToggle || !gamesNavMenu) return;
  gamesNavMenu.hidden = true;
  gamesNavToggle.setAttribute("aria-expanded", "false");
};
gamesNavToggle.onclick = () => {
  const opening = gamesNavMenu.hidden;
  gamesNavMenu.hidden = !opening;
  gamesNavToggle.setAttribute("aria-expanded", String(opening));
};
document.addEventListener("click", event => {
  if (!event.target.closest(".games-nav-wrap")) closeGamesMenu();
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape") closeGamesMenu();
});
const siteMenuToggle = document.querySelector("#site-menu-toggle");
const siteMenu = document.querySelector("#site-menu");
const closeSiteMenu = () => {
  siteMenu.hidden = true;
  siteMenuToggle.setAttribute("aria-expanded", "false");
};
siteMenuToggle.onclick = () => {
  const opening = siteMenu.hidden;
  siteMenu.hidden = !opening;
  siteMenuToggle.setAttribute("aria-expanded", String(opening));
};
document.querySelector("#site-menu-logout").onclick = () => {
  closeSiteMenu();
  showLogoutModal();
};
document.querySelector("#sidebar-minigames").onclick = () => { closeSiteMenu(); history.pushState({}, "", "/Quests/roclips"); render(); };
document.addEventListener("click", event => {
  if (event.target.closest("#site-menu a")) closeSiteMenu();
  else if (!event.target.closest(".site-menu-wrap")) closeSiteMenu();
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape") closeSiteMenu();
});
document.querySelector("#chat-open").onclick=openChat;
document.querySelector("#chat-close").onclick=()=>{document.querySelector("#chat").classList.remove("open");document.querySelector("#shade").classList.remove("open")};
document.querySelector("#shade").onclick=document.querySelector("#chat-close").onclick;
if(sb)sb.auth.onAuthStateChange(async(event,s)=>{
 user=s?.user||null;
 if(event==="PASSWORD_RECOVERY"){
  passwordRecoveryMode=true;
  history.replaceState({},"","/reset-password");
  await loadProfile();navRender();passwordResetCompletePage();return;
 }
 profile=null;if(user)await loadProfile();navRender();chatStarted=false;
});
refresh().then(async()=>{await handleRobloxReturn();await handleDiscordReturn();render()});
async function initPanelUsers(){
 const root=document.querySelector("#cp-users");
 if(!root)return;
 const searchInput=root.querySelector("#cp-user-search");
 const rows=root.querySelector("#cp-user-rows");
 const count=root.querySelector("#cp-user-count");
 const status=root.querySelector("#cp-user-status");
 const prev=root.querySelector("#cp-user-prev");
 const next=root.querySelector("#cp-user-next");
 const pageLabel=root.querySelector("#cp-user-page");
 const details=root.querySelector("#cp-user-details");
 let page=1,query="",users=[],hasMore=false,requestId=0,searchTimer=null;
 const fmtDate=value=>value?new Date(value).toLocaleDateString(undefined,{year:"numeric",month:"short",day:"numeric"}):"—";
 const safe=value=>esc(value??"—");
 const accountStatus=u=>u.banned_until&&new Date(u.banned_until)>new Date()?"Restricted": "Active";
 const connected=u=>[u.roblox_username?"Roblox":"",u.discord_username?"Discord":""].filter(Boolean).join(" · ")||"None";
 function showDetails(u){
  details.hidden=false;
  details.innerHTML='<div class="cp-user-detail-head"><div><h2>'+safe(u.username||u.email||"ROW.GG member")+'</h2><p>'+safe(u.email)+'</p></div><button type="button" id="cp-user-close-details">Close</button></div>'+
   '<div class="cp-user-detail-grid">'+
   '<div class="cp-user-detail-item"><span>ROW.GG username</span><strong>'+safe(u.username)+'</strong></div>'+
   '<div class="cp-user-detail-item"><span>Role</span><strong>'+safe(u.role)+'</strong></div>'+
   '<div class="cp-user-detail-item"><span>Account status</span><strong>'+safe(accountStatus(u))+'</strong></div>'+
   '<div class="cp-user-detail-item"><span>Email verification</span><strong>'+(u.email_confirmed_at?"Verified":"Not verified")+'</strong></div>'+
   '<div class="cp-user-detail-item"><span>Joined</span><strong>'+safe(fmtDate(u.created_at))+'</strong></div>'+
   '<div class="cp-user-detail-item"><span>Last sign-in</span><strong>'+safe(u.last_sign_in_at?new Date(u.last_sign_in_at).toLocaleString():"Never recorded")+'</strong></div>'+
   '<div class="cp-user-detail-item"><span>Roblox account</span><strong>'+safe(u.roblox_username||"Not connected")+'</strong></div>'+
   '<div class="cp-user-detail-item"><span>Roblox user ID</span><strong>'+safe(u.roblox_user_id)+'</strong></div>'+
   '<div class="cp-user-detail-item"><span>Discord account</span><strong>'+safe(u.discord_username||"Not connected")+'</strong></div>'+
   '<div class="cp-user-detail-item"><span>Discord user ID</span><strong>'+safe(u.discord_user_id)+'</strong></div>'+
   '<div class="cp-user-detail-item"><span>User ID</span><strong>'+safe(u.id)+'</strong></div>'+
   '<div class="cp-user-detail-item"><span>Connected accounts</span><strong>'+safe(connected(u))+'</strong></div></div>'+
   '<button type="button" class="cp-user-copy" id="cp-user-copy-id" data-user-id="'+safe(u.id)+'">Copy user ID</button>';
  details.querySelector("#cp-user-close-details").onclick=()=>{details.hidden=true;details.innerHTML=""};
  details.querySelector("#cp-user-copy-id").onclick=async e=>{try{await navigator.clipboard.writeText(e.currentTarget.dataset.userId);e.currentTarget.textContent="Copied"}catch{e.currentTarget.textContent="Copy unavailable"}};
 }
 function draw(){
  if(!users.length){
   rows.innerHTML='<tr><td colspan="6" class="cp-users-empty">'+(query?"No matching accounts found.":"No accounts found on this page.")+'</td></tr>';
  }else{
   rows.innerHTML=users.map((u,i)=>'<tr><td><button class="cp-user-select" type="button" data-panel-user="'+i+'"><strong>'+safe(u.email||u.username||"ROW.GG member")+'</strong><small>'+safe(String(u.id).slice(0,8))+'…</small></button></td>'+
    '<td>'+safe(u.username)+'</td><td><span class="cp-user-pill">'+safe(u.role)+'</span></td><td>'+safe(connected(u))+'</td><td>'+safe(fmtDate(u.created_at))+'</td><td>'+safe(accountStatus(u))+'</td></tr>').join("");
   rows.querySelectorAll("[data-panel-user]").forEach(button=>button.onclick=()=>showDetails(users[Number(button.dataset.panelUser)]));
  }
  count.textContent=query?(window.__cpUserTotal+" matching account(s)"):"Page "+page+" · "+users.length+" account(s)";
  pageLabel.textContent="Page "+page;
  prev.disabled=page<=1;
  next.disabled=!hasMore;
 }
 async function load(){
  const thisRequest=++requestId;
  status.textContent="Loading…";
  rows.innerHTML='<tr><td colspan="6" class="cp-users-empty">Loading accounts…</td></tr>';
  details.hidden=true;
  if(!sb||!user){status.textContent="Sign in required.";return}
  const {data,error}=await sb.functions.invoke("rowgg-admin",{body:{action:"list_users",page,query}});
  if(thisRequest!==requestId)return;
  if(error||!data?.users){
   let message=data?.error||error?.message||"Could not load users.";
   if(error?.context){try{const payload=await error.context.clone().json();message=payload?.error||message}catch{}}
   status.textContent=message;
   rows.innerHTML='<tr><td colspan="6" class="cp-users-empty">'+safe(message)+'</td></tr>';
   count.textContent="User list unavailable";
   prev.disabled=true;next.disabled=true;
   return;
  }
  users=data.users;
  hasMore=Boolean(data.has_more);
  window.__cpUserTotal=data.total??users.length;
  status.textContent=data.search_truncated?"Search reached its 20,000-account scan limit. Refine the search.":"";
  draw();
 }
 searchInput.addEventListener("input",()=>{
  clearTimeout(searchTimer);
  searchTimer=setTimeout(()=>{query=searchInput.value.trim();page=1;load()},450);
 });
 root.querySelector("#cp-user-refresh").onclick=()=>load();
 prev.onclick=()=>{if(page>1){page--;load()}};
 next.onclick=()=>{if(hasMore){page++;load()}};
 await load();
}


async function initPanelQuests(){
 const root=document.querySelector("#cp-quests");if(!root)return;
 const $=id=>root.querySelector("#"+id);
 const list=$("cp-quest-list"),count=$("cp-quest-count"),search=$("cp-quest-search"),categoryFilter=$("cp-quest-category"),statusFilter=$("cp-quest-status"),editor=$("cp-quest-editor"),form=$("cp-quest-form"),formStatus=$("cp-quest-form-status");
 let quests=[],editingId=null;
 const safe=v=>esc(v??"—");
 const eventLabels={app_open:"Open ROCLIPS",clip_saved:"Save clip",clip_15s:"Create 15-second clip",clip_exported:"Export clip",website_visit:"Visit ROW.GG",page_visit:"Visit pages",first_review:"First review",review_submitted:"Submit review",discord_connected:"Connect Discord",roblox_connected:"Connect Roblox",creator_journey:"Save and export clip",milestone_claims_5:"Complete 5 quests",milestone_claims_15:"Complete 15 quests",milestone_claims_30:"Complete 30 quests",milestone_rc_50:"Earn 50 RC"};
 const val=id=>$(id).value;
 function populateCategories(){
  const current=categoryFilter.value;
  const cats=[...new Set(quests.map(q=>q.category))].sort();
  categoryFilter.innerHTML='<option value="">All categories</option>'+cats.map(c=>'<option value="'+safe(c)+'">'+safe(c)+'</option>').join("");
  categoryFilter.value=cats.includes(current)?current:"";
 }
 function render(){
  const q=search.value.trim().toLowerCase(),cat=categoryFilter.value,state=statusFilter.value;
  const filtered=quests.filter(item=>{
   const match=[item.id,item.title,item.description,item.category,item.event_type].join(" ").toLowerCase().includes(q);
   return match&&(!cat||item.category===cat)&&(!state||(state==="active"&&item.active)||(state==="inactive"&&!item.active));
  });
  count.textContent=filtered.length+" of "+quests.length+" quests";
  if(!filtered.length){list.innerHTML='<div class="cp-users-empty">No quests match these filters.</div>';return}
  list.innerHTML=filtered.map(item=>'<article class="cp-quest-card '+(item.active?"":"is-inactive")+'"><div class="cp-quest-card-main"><div class="cp-quest-card-top"><span class="cp-user-pill">'+safe(item.category)+'</span><span class="cp-quest-state '+(item.active?"active":"inactive")+'">'+(item.active?"ACTIVE":"INACTIVE")+'</span></div><h3>'+safe(item.title)+'</h3><p>'+safe(item.description)+'</p><div class="cp-quest-meta"><span>'+safe(eventLabels[item.event_type]||item.event_type)+'</span><span>Target: '+safe(item.target_count)+'</span><span>＋'+safe(item.reward_rc)+' RC</span><span>'+safe(item.period)+'</span><span>ID: '+safe(item.id)+'</span></div></div><div class="cp-quest-card-actions"><button type="button" data-edit-quest="'+safe(item.id)+'">Edit</button><button type="button" data-toggle-quest="'+safe(item.id)+'">'+(item.active?"Deactivate":"Activate")+'</button></div></article>').join("");
  list.querySelectorAll("[data-edit-quest]").forEach(b=>b.onclick=()=>openEditor(quests.find(q=>q.id===b.dataset.editQuest)));
  list.querySelectorAll("[data-toggle-quest]").forEach(b=>b.onclick=()=>toggleQuest(quests.find(q=>q.id===b.dataset.toggleQuest)));
 }
 async function request(action,values={}){
  if(!sb||!user)throw new Error("Sign in required.");
  const {data,error}=await sb.functions.invoke("rowgg-admin",{body:{action,...values}});
  if(error||data?.error){let message=data?.error||error?.message||"Admin request failed.";if(error?.context){try{message=(await error.context.clone().json())?.error||message}catch{}}throw new Error(message)}
  return data;
 }
 async function load(){
  list.innerHTML='<div class="cp-users-empty">Loading quests…</div>';count.textContent="Loading…";
  try{const data=await request("list_quests");quests=data.quests||[];populateCategories();render()}
  catch(e){list.innerHTML='<div class="cp-users-empty">'+safe(e.message)+'</div>';count.textContent="Could not load quests"}
 }
 function openEditor(item){
  editingId=item?.id||null;
  $("cp-quest-editor-title").textContent=editingId?"Edit quest":"Add quest";
  $("cp-q-id").disabled=Boolean(editingId);
  $("cp-q-id").value=item?.id||"";
  $("cp-q-title").value=item?.title||"";
  $("cp-q-description").value=item?.description||"";
  $("cp-q-category").value=item?.category||"ROCLIPS";
  $("cp-q-event").value=item?.event_type||"app_open";
  $("cp-q-target").value=item?.target_count??1;
  $("cp-q-reward").value=item?.reward_rc??1;
  $("cp-q-period").value=item?.period||"lifetime";
  $("cp-q-sort").value=item?.sort_order??100;
  $("cp-q-active").checked=item?.active??true;
  formStatus.textContent="";
  editor.hidden=false;editor.scrollIntoView({behavior:"smooth",block:"start"});
 }
 function closeEditor(){editor.hidden=true;form.reset();editingId=null}
 async function toggleQuest(item){
  if(!item)return;
  const action=item.active?"deactivate":"activate";
  if(!confirm((item.active?"Deactivate":"Activate")+' "'+item.title+'"?'))return;
  try{
   await request("update_quest",{id:item.id,title:item.title,description:item.description,category:item.category,event_type:item.event_type,target_count:item.target_count,reward_rc:item.reward_rc,period:item.period,sort_order:item.sort_order,active:!item.active});
   await load();
  }catch(e){alert(e.message)}
 }
 $("cp-quest-add").onclick=()=>openEditor(null);
 $("cp-quest-refresh").onclick=load;
 $("cp-quest-close").onclick=closeEditor;
 $("cp-quest-cancel").onclick=closeEditor;
 search.oninput=render;categoryFilter.onchange=render;statusFilter.onchange=render;
 form.onsubmit=async e=>{
  e.preventDefault();const save=$("cp-quest-save");save.disabled=true;formStatus.textContent="Saving…";
  const payload={id:val("cp-q-id").trim().toLowerCase(),title:val("cp-q-title").trim(),description:val("cp-q-description").trim(),category:val("cp-q-category").trim().toUpperCase(),event_type:val("cp-q-event"),target_count:Number(val("cp-q-target")),reward_rc:Number(val("cp-q-reward")),period:val("cp-q-period"),sort_order:Number(val("cp-q-sort")),active:$("cp-q-active").checked};
  try{
   const data=await request(editingId?"update_quest":"create_quest",payload);
   formStatus.textContent=data.message||"Saved.";
   await load();closeEditor();
  }catch(err){formStatus.textContent=err.message}
  finally{save.disabled=false}
 };
 await load();
}

async function initPanelProducts(){
 const root=document.querySelector("#cp-products");if(!root)return;
 const $=id=>root.querySelector("#"+id);
 const list=$("cp-product-list"),count=$("cp-product-count"),search=$("cp-product-search"),catalogFilter=$("cp-product-catalog"),statusFilter=$("cp-product-status"),editor=$("cp-product-editor"),form=$("cp-product-form"),formStatus=$("cp-product-form-status");
 let items=[],editingKey=null;
 const safe=value=>esc(value??"—");
 const defaults=[...products.map((p,i)=>({...p,catalog:"products",active:true,sort_order:i})),...robloxProducts.map((p,i)=>({...p,catalog:"roblox",active:true,sort_order:i}))];
 async function request(action,values={}){
  if(!sb||!user)throw new Error("Sign in required.");
  const {data,error}=await sb.functions.invoke("rowgg-admin",{body:{action,...values}});
  if(error||data?.error){let message=data?.error||error?.message||"Admin request failed.";if(error?.context){try{message=(await error.context.clone().json())?.error||message}catch{}}throw new Error(message)}
  return data;
 }
 function render(){
  const q=search.value.trim().toLowerCase(),catalog=catalogFilter.value,state=statusFilter.value;
  const filtered=items.filter(item=>[item.slug,item.name,item.desc,item.url,item.catalog].join(" ").toLowerCase().includes(q)&&(!catalog||item.catalog===catalog)&&(!state||(state==="active"&&item.active)||(state==="inactive"&&!item.active)));
  count.textContent=filtered.length+" of "+items.length+" products";
  if(!filtered.length){list.innerHTML='<div class="cp-users-empty">No products match these filters.</div>';return}
  list.innerHTML=filtered.map(item=>'<article class="cp-quest-card '+(item.active?"":"is-inactive")+'"><div class="cp-quest-card-main"><div class="cp-quest-card-top"><span class="cp-user-pill">'+(item.catalog==="roblox"?"ROBLOX":"ROW.GG")+'</span><span class="cp-quest-state '+(item.active?"active":"inactive")+'">'+(item.active?"ACTIVE":"INACTIVE")+'</span></div><h3>'+safe(item.name)+'</h3><p>'+safe(item.desc)+'</p><div class="cp-quest-meta"><span>ID: '+safe(item.slug)+'</span><span>Order: '+safe(item.sort_order)+'</span><span>'+safe(item.url||"No URL")+'</span></div></div><div class="cp-quest-card-actions"><button type="button" data-edit-product="'+safe(item.catalog+"|"+item.slug)+'">Edit</button><button type="button" data-toggle-product="'+safe(item.catalog+"|"+item.slug)+'">'+(item.active?"Deactivate":"Activate")+'</button></div></article>').join("");
  list.querySelectorAll("[data-edit-product]").forEach(button=>button.onclick=()=>openEditor(items.find(item=>item.catalog+"|"+item.slug===button.dataset.editProduct)));
  list.querySelectorAll("[data-toggle-product]").forEach(button=>button.onclick=()=>toggleProduct(items.find(item=>item.catalog+"|"+item.slug===button.dataset.toggleProduct)));
 }
 async function load(){
  list.innerHTML='<div class="cp-users-empty">Loading products…</div>';count.textContent="Loading…";
  try{
   const data=await request("list_products"),overrides=data.products||[];
   const map=new Map(overrides.map(row=>[row.catalog+"|"+row.slug,row]));
   items=defaults.map(base=>{
    const row=map.get(base.catalog+"|"+base.slug);if(!row)return base;
    map.delete(base.catalog+"|"+base.slug);
    return {...base,name:row.name,desc:row.description,url:row.official_url||"#",cardImage:row.card_image||base.cardImage,detailImage:row.detail_image||base.detailImage,logoImage:row.logo_image||base.logoImage,active:row.active,sort_order:row.sort_order};
   });
   for(const row of map.values())items.push({catalog:row.catalog,slug:row.slug,name:row.name,desc:row.description,url:row.official_url||"#",image:"images/app-placeholder.svg",cardImage:row.card_image||"",detailImage:row.detail_image||"",logoImage:row.logo_image||"",active:row.active,sort_order:row.sort_order});
   items.sort((a,b)=>a.catalog.localeCompare(b.catalog)||Number(a.sort_order)-Number(b.sort_order)||a.name.localeCompare(b.name));render();
  }catch(error){list.innerHTML='<div class="cp-users-empty">'+safe(error.message)+'</div>';count.textContent="Could not load products"}
 }
 function openEditor(item){
  editingKey=item?item.catalog+"|"+item.slug:null;
  $("cp-product-editor-title").textContent=item?"Edit product":"Add product";
  $("cp-p-catalog").disabled=Boolean(item);$("cp-p-slug").disabled=Boolean(item);
  $("cp-p-catalog").value=item?.catalog||"products";$("cp-p-slug").value=item?.slug||"";
  $("cp-p-name").value=item?.name||"";$("cp-p-url").value=item?.url||"";
  $("cp-p-description").value=item?.desc||"";$("cp-p-sort").value=item?.sort_order??100;
  $("cp-p-active").checked=item?.active??true;formStatus.textContent="";
  editor.hidden=false;editor.scrollIntoView({behavior:"smooth",block:"start"});
 }
 function closeEditor(){editor.hidden=true;form.reset();editingKey=null}
 async function save(item){await request("save_product",{catalog:item.catalog,slug:item.slug,name:item.name,description:item.desc,official_url:item.url,sort_order:item.sort_order,active:item.active})}
 async function toggleProduct(item){
  if(!item)return;
  if(!confirm((item.active?"Deactivate":"Activate")+' "'+item.name+'" in the '+(item.catalog==="roblox"?"Roblox":"ROW.GG")+' catalog?'))return;
  try{await save({...item,active:!item.active});await load()}catch(error){alert(error.message)}
 }
 $("cp-product-add").onclick=()=>openEditor(null);$("cp-product-refresh").onclick=load;
 $("cp-product-close").onclick=closeEditor;$("cp-product-cancel").onclick=closeEditor;
 search.oninput=render;catalogFilter.onchange=render;statusFilter.onchange=render;
 form.onsubmit=async event=>{
  event.preventDefault();const button=$("cp-product-save");button.disabled=true;formStatus.textContent="Saving…";
  const item={catalog:$("cp-p-catalog").value,slug:$("cp-p-slug").value.trim(),name:$("cp-p-name").value.trim(),desc:$("cp-p-description").value.trim(),url:$("cp-p-url").value.trim()||"#",sort_order:Number($("cp-p-sort").value),active:$("cp-p-active").checked};
  if(!editingKey&&items.some(existing=>existing.catalog===item.catalog&&existing.slug.toLowerCase()===item.slug.toLowerCase())){formStatus.textContent="That product ID already exists in this catalog.";button.disabled=false;return}
  try{await save(item);await load();closeEditor()}catch(error){formStatus.textContent=error.message}finally{button.disabled=false}
 };
 await load();
}

async function initPanelLogs(){
 const root=document.querySelector("#cp-logs");if(!root)return;
 const output=root.querySelector("#cp-logs-output"),form=root.querySelector("#cp-logs-form"),input=root.querySelector("#cp-logs-command"),run=root.querySelector("#cp-logs-run");
 let page=1,limit=25,query="";
 const add=(value,kind="")=>{const line=document.createElement("div");line.className="cp-terminal-line"+(kind?" cp-terminal-"+kind:"");line.textContent=value;output.appendChild(line);output.scrollTop=output.scrollHeight;};
 const request=async()=>{if(!sb||!user)throw new Error("Sign in required.");const {data,error}=await sb.functions.invoke("rowgg-admin",{body:{action:"list_admin_logs",page,limit,query}});if(error||data?.error){let message=data?.error||error?.message||"Could not load activity logs.";if(error?.context){try{message=(await error.context.clone().json())?.error||message}catch{}}throw new Error(message)}return data;};
 const load=async()=>{run.disabled=true;try{const data=await request();add("Showing "+data.logs.length+" of "+data.total+" matching entries · page "+data.page,"success");if(!data.logs.length)add("No matching activity entries.");for(const item of data.logs){const when=item.created_at?new Date(item.created_at).toLocaleString():"Unknown time";add("#"+item.id+" · "+when,"muted");add("Action: "+item.action+" · Actor role: "+item.actor_role);add("Actor ID: "+item.actor_user_id);if(item.target_email||item.target_user_id)add("Target: "+(item.target_email||"")+(item.target_user_id?" · "+item.target_user_id:""));if(item.after_value&&Object.keys(item.after_value).length)add("After: "+JSON.stringify(item.after_value));if(item.before_value&&Object.keys(item.before_value).length)add("Before: "+JSON.stringify(item.before_value));if(item.details&&Object.keys(item.details).length)add("Details: "+JSON.stringify(item.details));add("—","muted");}if(data.has_more)add("More results available. Use /logs page "+(page+1)+".","muted");}catch(error){add(error.message,"error")}finally{run.disabled=false;}};
 const execute=async raw=>{const trimmed=raw.trim();if(!trimmed)return;add("› "+trimmed,"command");const parts=trimmed.match(/(?:[^\s"]+|"[^"]*")+/g)||[];const tokens=parts.map(part=>part.replace(/^"|"$/g,""));if(tokens[0]?.toLowerCase()!=="/logs"){add("Commands must start with /logs. Type /logs help.","error");return;}const sub=(tokens[1]||"help").toLowerCase();if(sub==="help"){add("Available commands:","success");add("/logs help                 Show this help");add("/logs recent [limit]       Show newest admin activity");add("/logs search <text>        Search action, actor role, target email or IDs");add("/logs page <number>        Open a result page");add("/logs clear                Clear console output");return;}if(sub==="clear"){output.innerHTML="";add("Console cleared.","muted");return;}if(sub==="recent"){limit=Math.max(10,Math.min(100,Number(tokens[2])||25));query="";page=1;await load();return;}if(sub==="search"){query=tokens.slice(2).join(" ").trim();if(!query){add("Usage: /logs search <text>","error");return;}page=1;await load();return;}if(sub==="page"){const next=Number(tokens[2]);if(!Number.isInteger(next)||next<1||next>500){add("Page must be a whole number from 1 to 500.","error");return;}page=next;await load();return;}add("Unknown /logs command. Type /logs help.","error");};
 form.onsubmit=async event=>{event.preventDefault();const value=input.value;input.value="";await execute(value);};
 root.querySelector("#cp-logs-clear").onclick=()=>{output.innerHTML="";add("Console cleared. Type /logs help to continue.","muted");};
}


async function initPanelCommands(){
 const root=document.querySelector("#cp-commands");if(!root)return;
 const output=root.querySelector("#cp-command-output"),form=root.querySelector("#cp-command-form"),input=root.querySelector("#cp-command-input"),run=root.querySelector("#cp-command-run");
 const add=(value,kind="")=>{const line=document.createElement("div");line.className="cp-terminal-line"+(kind?" cp-terminal-"+kind:"");line.textContent=value;output.appendChild(line);output.scrollTop=output.scrollHeight;};
 const request=async(action,values={})=>{
  if(!sb||!user)throw new Error("Sign in required.");
  const {data,error}=await sb.functions.invoke("rowgg-admin",{body:{action,...values}});
  if(error||data?.error){let message=data?.error||error?.message||"Command failed.";if(error?.context){try{message=(await error.context.clone().json())?.error||message}catch{}}throw new Error(message)}
  return data;
 };
 const help=()=>{
  add("ANNOUNCEMENTS","success");
  add('/announce create "Title" "Message" start:2026-12-25T18:00:00Z end:2026-12-25T20:00:00Z');
  add("/announce list");
  add("/announce cancel <announcement-id>");
  add("RC RAIN","success");
  add("/rain create amount:100 start:2026-12-25T18:00:00Z end:2026-12-25T18:15:00Z");
  add("/rain list");
  add("/rain settle <rain-id>  (after the event ends)");
  add("/rain cancel <rain-id>");
  add("GENERAL");
  add("/commands help");
  add('Use quoted text for titles/messages. Times must be UTC ISO-8601 and end in Z.');
 };
 const parseTime=value=>{if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(value))return null;const date=new Date(value);return Number.isFinite(date.getTime())?date.toISOString():null;};
 const showAnnouncements=async()=>{
  const data=await request("list_announcements");
  add("Recent announcements: "+data.announcements.length,"success");
  if(!data.announcements.length){add("No announcements found.");return}
  for(const a of data.announcements){add(a.id+" · "+a.status+" · "+a.title);add("Starts "+new Date(a.starts_at).toLocaleString()+" · Ends "+new Date(a.ends_at).toLocaleString());}
 };
 const showRain=async()=>{
  const data=await request("list_rain");
  add("Recent rain events: "+data.rain_events.length,"success");
  if(!data.rain_events.length){add("No rain events found.");return}
  for(const r of data.rain_events){add(r.id+" · "+r.status+" · "+Number(r.pool_rc).toLocaleString()+" RC");add("Starts "+new Date(r.starts_at).toLocaleString()+" · Ends "+new Date(r.ends_at).toLocaleString()+(r.eligible_count!==null?" · Eligible "+r.eligible_count:""));}
 };
 const execute=async raw=>{
  const trimmed=raw.trim();if(!trimmed)return;
  add("› "+trimmed,"command");
  const parts=trimmed.match(/(?:[^\s"]+|"[^"]*")+/g)||[];
  const tokens=parts.map(part=>part.replace(/^"|"$/g,""));
  const rootCmd=(tokens[0]||"").toLowerCase(),sub=(tokens[1]||"").toLowerCase();
  if(rootCmd==="/commands"||rootCmd==="/help"){help();return}
  if(rootCmd!=="/announce"&&rootCmd!=="/rain"){add("Unknown command. Type /commands help.","error");return}
  run.disabled=true;
  try{
   if(rootCmd==="/announce"){
    if(sub==="list"){await showAnnouncements();return}
    if(sub==="create"){
     const title=tokens[2],message=tokens[3],fields=Object.fromEntries(tokens.slice(4).map(x=>{const i=x.indexOf(":");return i>0?[x.slice(0,i).toLowerCase(),x.slice(i+1)]:["",""]}));
     const starts_at=parseTime(fields.start||""),ends_at=parseTime(fields.end||"");
     if(!title||!message||!starts_at||!ends_at){add('Usage: /announce create "Title" "Message" start:YYYY-MM-DDTHH:mm:ssZ end:YYYY-MM-DDTHH:mm:ssZ',"error");return}
     if(!confirm("Publish this ROW.GG announcement? It will appear publicly during its scheduled window."))return;
     const data=await request("create_announcement",{title,message,starts_at,ends_at});
     add("Announcement created: "+data.announcement.id,"success");
     add("It will be visible from "+new Date(starts_at).toLocaleString()+" until "+new Date(ends_at).toLocaleString()+".");
     if(data.audit_logged===false)add("Warning: the announcement was created but its audit entry failed.","error");
     return;
    }
    if(sub==="cancel"){
     const id=tokens[2];if(!id){add("Usage: /announce cancel <announcement-id>","error");return}
     if(!confirm("Cancel announcement "+id+"?"))return;
     const data=await request("cancel_announcement",{id});add("Announcement cancelled: "+data.announcement.title,"success");
     if(data.audit_logged===false)add("Warning: cancellation audit entry failed.","error");return;
    }
    add("Unknown /announce command. Type /commands help.","error");return;
   }
   if(sub==="list"){await showRain();return}
   if(sub==="create"){
    const fields=Object.fromEntries(tokens.slice(2).map(x=>{const i=x.indexOf(":");return i>0?[x.slice(0,i).toLowerCase(),x.slice(i+1)]:["",""]}));
    const amount=Number(fields.amount),starts_at=parseTime(fields.start||""),ends_at=parseTime(fields.end||"");
    if(!Number.isSafeInteger(amount)||amount<1||!starts_at||!ends_at){add("Usage: /rain create amount:100 start:YYYY-MM-DDTHH:mm:ssZ end:YYYY-MM-DDTHH:mm:ssZ","error");return}
    if(!confirm("Schedule a "+amount.toLocaleString()+" RC rain pool? Eligible members must send at least one Global Chat message during the event."))return;
    const data=await request("create_rain",{pool_rc:amount,starts_at,ends_at});add("Rain event scheduled: "+data.rain.id,"success");
    add("Pool: "+amount.toLocaleString()+" RC · "+new Date(starts_at).toLocaleString()+" → "+new Date(ends_at).toLocaleString());
    if(data.audit_logged===false)add("Warning: event created but audit entry failed.","error");return;
   }
   if(sub==="settle"){
    const id=tokens[2];if(!id){add("Usage: /rain settle <rain-id>","error");return}
    if(!confirm("Settle rain event "+id+"? This distributes the RC pool equally to eligible Global Chat participants and cannot be undone."))return;
    const data=await request("settle_rain",{id}),result=data.settlement;
    add(result.already_settled?"This rain event was already settled.":"Rain settled successfully.","success");
    add("Eligible participants: "+result.eligible_count+" · Base share: "+result.base_rc+" RC · Extra 1 RC recipients: "+result.remainder_rc);
    if(data.audit_logged===false)add("Warning: settlement completed but audit entry failed.","error");return;
   }
   if(sub==="cancel"){
    const id=tokens[2];if(!id){add("Usage: /rain cancel <rain-id>","error");return}
    if(!confirm("Cancel rain event "+id+"?"))return;
    const data=await request("cancel_rain",{id});add("Rain event cancelled: "+data.rain.id,"success");
    if(data.audit_logged===false)add("Warning: cancellation audit entry failed.","error");return;
   }
   add("Unknown /rain command. Type /commands help.","error");
  }catch(error){add(error.message,"error")}
  finally{run.disabled=false}
 };
 form.onsubmit=async event=>{event.preventDefault();const value=input.value;input.value="";await execute(value)};
 root.querySelector("#cp-command-clear").onclick=()=>{output.innerHTML="";add("Console cleared. Type /commands help to continue.","muted")};
}

async function initPanelRoles(){
 const root=document.querySelector("#cp-roles");if(!root)return;
 const output=root.querySelector("#cp-role-output"),form=root.querySelector("#cp-role-form"),input=root.querySelector("#cp-role-command"),run=root.querySelector("#cp-role-run");
 const add=(value,kind="")=>{
  const line=document.createElement("div");line.className="cp-terminal-line"+(kind?" cp-terminal-"+kind:"");line.textContent=value;output.appendChild(line);output.scrollTop=output.scrollHeight;
 };
 const request=async(action,values={})=>{
  if(!sb||!user)throw new Error("Sign in required.");
  const {data,error}=await sb.functions.invoke("rowgg-admin",{body:{action,...values}});
  if(error||data?.error){let message=data?.error||error?.message||"Admin request failed.";if(error?.context){try{message=(await error.context.clone().json())?.error||message}catch{}}throw new Error(message)}
  return data;
 };
 const help=()=>{
  add("Available commands:","success");
  add("/role help                         Show this help");
  add("/role list                         List available roles");
  add("/role info <username|email|id>      Inspect an account's current role");
  add("/role set <username|email|id> <role> Assign a role");
  add("/role remove <username|email|id>    Set the account back to Member");
  add("Roles: Owner, Administrator, Moderator, Supporter, Giveaway Manager, Member");
  add("Role names containing spaces may be quoted, e.g. \"Giveaway Manager\".");
 };
 const execute=async(raw)=>{
  const trimmed=raw.trim();if(!trimmed)return;
  add("› "+trimmed,"command");
  const parts=trimmed.match(/(?:[^\s"]+|"[^"]*")+/g)||[];
  const tokens=parts.map(part=>part.replace(/^"|"$/g,""));
  if(tokens[0]?.toLowerCase()!=="/role"){add("Unknown command. Commands must start with /role. Type /role help.","error");return}
  const sub=(tokens[1]||"help").toLowerCase();
  if(sub==="help"){help();return}
  if(sub==="list"){
   add("Available roles: Owner, Administrator, Moderator, Supporter, Giveaway Manager, Member","success");
   add("Permission: Owner manages all roles. Administrator manages Moderator, Supporter, Giveaway Manager and Member.");return;
  }
  if(sub==="info"){
   if(!tokens[2]){add("Usage: /role info <username|email|user-id>","error");return}
   try{const result=await request("role_lookup",{target:tokens[2]});const u=result.user;add("Account: "+(u.username||"No username")+" · "+(u.email||u.id),"success");add("User ID: "+u.id);add("Current role: "+u.role)}
   catch(error){add(error.message,"error")}return;
  }
  if(sub==="set"||sub==="remove"){
   const target=tokens[2],role=sub==="remove"?"Member":tokens.slice(3).join(" ");
   if(!target||!role){add("Usage: /role set <username|email|user-id> <role>","error");return}
   const canonical=["Owner","Administrator","Moderator","Supporter","Giveaway Manager","Member"].find(value=>value.toLowerCase()===role.toLowerCase());
   if(!canonical){add("Unknown role. Type /role list to see valid roles.","error");return}
   if(!confirm((sub==="remove"?"Set":"Assign")+" "+target+" to the "+canonical+" role?"))return;
   run.disabled=true;
   try{const result=await request("role_set",{target,role:canonical});add(result.message,"success");if(result.audit_logged===false)add("Warning: the role changed, but its audit entry could not be saved.","error")}
   catch(error){add(error.message,"error")}
   finally{run.disabled=false}
   return;
  }
  add("Unknown /role subcommand. Type /role help.","error");
 };
 form.onsubmit=async event=>{event.preventDefault();const value=input.value;input.value="";await execute(value)};
 root.querySelector("#cp-role-clear").onclick=()=>{output.innerHTML="";add("Terminal cleared. Type /role help to continue.","muted")};
}
})();


// ROW.GG cursor glow — lightweight, mouse-only and accessibility-aware.
if (window.matchMedia("(hover: hover) and (pointer: fine)").matches &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const cursorGlow = document.createElement("div");
  cursorGlow.className = "cursor-glow";
  cursorGlow.setAttribute("aria-hidden", "true");
  document.body.appendChild(cursorGlow);

  let glowX = -300, glowY = -300, targetX = -300, targetY = -300;
  let glowFrame = 0;

  const moveGlow = () => {
    glowX += (targetX - glowX) * 0.18;
    glowY += (targetY - glowY) * 0.18;
    cursorGlow.style.transform = `translate3d(${glowX}px, ${glowY}px, 0) translate(-50%, -50%)`;
    if (Math.abs(targetX - glowX) > 0.2 || Math.abs(targetY - glowY) > 0.2) {
      glowFrame = requestAnimationFrame(moveGlow);
    } else {
      glowFrame = 0;
    }
  };

  window.addEventListener("pointermove", event => {
    if (event.pointerType === "touch") return;
    targetX = event.clientX;
    targetY = event.clientY;
    cursorGlow.classList.add("is-visible");
    if (!glowFrame) glowFrame = requestAnimationFrame(moveGlow);
  }, { passive: true });

  document.documentElement.addEventListener("pointerleave", () => {
    cursorGlow.classList.remove("is-visible");
  });
  document.documentElement.addEventListener("pointerenter", () => {
    cursorGlow.classList.add("is-visible");
  });
}
