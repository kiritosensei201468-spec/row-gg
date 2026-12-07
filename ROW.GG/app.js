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
let user=null,profile=null,channel=null,chatStarted=false,productRatings={},revealObserver=null,currentCatalogBase="/products",rcBalance=null;

const products = [
  { slug:"Madium", name:"Madium", desc:`Madium Executor is a Roblox Lua executor built for users who want reliable script execution, strong anti-detection tools, and high compatibility.
Designed for Roblox Web users, Madium Executor delivers fast injection, HWID seed randomizer, emulator support, 99% UNC and 100% SUNC compatibility, along with frequent updates. Its clean interface makes script execution simple while giving experienced users the advanced tools they expect.`, image:"images/app1.png", url:"https://create.roblox.com/" },
  { slug:"blender", name:"Blender", desc:"Create 3D models, animations and visual effects.", image:"images/blender.svg", url:"https://www.blender.org/download/" },
  { slug:"obs-studio", name:"OBS Studio", desc:"Record video and livestream your projects.", image:"images/obs-studio.svg", url:"https://obsproject.com/download" },
  { slug:"visual-studio-code", name:"Visual Studio Code", desc:"A powerful code editor for your development workflow.", image:"images/vscode.svg", url:"https://code.visualstudio.com/download" },
  { slug:"github-desktop", name:"GitHub Desktop", desc:"Manage Git repositories with a visual interface.", image:"images/github-desktop.svg", url:"https://desktop.github.com/" },
  { slug:"krita", name:"Krita", desc:"Create digital paintings, illustrations and concept art.", image:"images/krita.svg", url:"https://krita.org/en/download/" },
  { slug:"gimp", name:"GIMP", desc:"Edit images and create graphics with a free image editor.", image:"images/gimp.svg", url:"https://www.gimp.org/downloads/" },
  { slug:"audacity", name:"Audacity", desc:"Record and edit audio for your projects.", image:"images/audacity.svg", url:"https://www.audacityteam.org/download/" },
  ...Array.from({length:5},(_,i)=>({slug:`app${i+9}`,name:`App ${i+9}`,desc:"Application details coming soon.",image:"images/app-placeholder.svg",url:"#"}))
];

const robloxProducts = Array.from({length:13},(_,i)=>({slug:`app${i+1}`,name:`app${i+1}`,desc:"Roblox application details coming soon.",image:"images/app-placeholder.svg",url:"#"}));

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
  const next = encodeURIComponent(path);
  location.replace(`/log-in?next=${next}`);
}

function getLoginDestination() {
  const next = new URLSearchParams(location.search).get("next");

  if (next && /^(?:\/products|\/Roblox\/products)(?:\/[a-z0-9-]+)?$/i.test(next)) {
    return next;
  }

  return "/products";
}
document.addEventListener("click",e=>{const a=e.target.closest("a");if(a&&a.origin===location.origin&&!a.target){e.preventDefault();go(a.pathname)}});
onpopstate=render;
async function loadProfile(){
 if(!sb||!user){profile=null;return}
 let result=await sb.from("profiles").select("id,username,roblox_user_id,roblox_username,roblox_avatar_url,discord_user_id,discord_username,discord_avatar_url").eq("id",user.id).maybeSingle();
 if(result.error && /discord_(user_id|username|avatar_url)/i.test(result.error.message||"")) result=await sb.from("profiles").select("id,username,roblox_user_id,roblox_username,roblox_avatar_url").eq("id",user.id).maybeSingle();
 if(result.error && /roblox_(user_id|username|avatar_url)/i.test(result.error.message||"")) result=await sb.from("profiles").select("id,username").eq("id",user.id).maybeSingle();
 if(!result.error)profile=result.data;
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
 <div class="hero-stats"><div><b>08</b><span>PRODUCTS</span></div><div><b>01</b><span>COMMUNITY</span></div><div><b>∞</b><span>POSSIBILITIES</span></div></div></div>
 <div class="showcase-wrap reveal"><div class="orbit orbit-one"></div><div class="orbit orbit-two"></div><div class="showcase"><div class="showcase-top"><span class="muted">ROW.GG / PRODUCTS</span><span class="live-pill"><i></i> LIVE COLLECTION</span></div>
 ${[{name:"Madium",image:"images/app1.png"},{name:"Solara",image:"images/app2.png"},{name:"Codex",image:"images/app3.png"},{name:"Delta",image:"images/app4.png"}].map(x=>`<div class="row"><img class="appicon" src="${x.image}" alt="${x.name}"><span><b>${x.name}</b><small>ROW.GG application</small></span><em>Available</em></div>`).join("")}<div class="showcase-bottom"><span>8 products in collection</span><span class="mini-bars"><i></i><i></i><i></i><i></i><i></i></span></div></div><div class="float-chip chip-a">✦ Curated tools</div><div class="float-chip chip-b">★ Community rated</div></div></section>
 <section class="sectionhead reveal"><div><div class="eyebrow">Explore ROW.GG</div><h2>Built for <span class="gradient">discovery.</span></h2><p>Everything you need to find your next favorite application.</p></div><a class="text-link" href="/products">Explore collection ↗</a></section>
 <section class="feature-grid"><article class="feature-card reveal"><div class="feature-icon">⌕</div><h3>Find faster</h3><p>Search the collection and get straight to the tools you're looking for.</p></article><article class="feature-card reveal"><div class="feature-icon">★</div><h3>Community reviews</h3><p>See ratings and feedback shared by the ROW.GG community.</p></article><article class="feature-card reveal"><div class="feature-icon">◉</div><h3>Stay connected</h3><p>Join the general chat and connect with other members.</p></article></section>
 <footer class="site-footer"><span>© ROW.GG</span><span><a href="/privacy">Privacy</a>　<a href="/terms">Terms</a>　<a href="#" target="_blank" rel="noopener">YouTube — add link</a>　<a href="https://discord.gg/tEZUkXa97" target="_blank" rel="noopener">Discord ↗</a></span></footer>`;
}
function card(p,base=currentCatalogBase){
 const r=productRatings[p.slug],rating=r?.avg?Number(r.avg).toFixed(1):"—",count=r?.count||0;
 return `<article class="card reveal" data-name="${esc(p.name.toLowerCase())}">
  <a class="card-art-link" href="${base}/${p.slug}" aria-label="Open ${esc(p.name)} details">
   <div class="art">
    <img class="art-preview" src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy">
    <span class="art-name">${esc(p.name)}</span><i class="art-arrow">↗</i>
    <div class="art-description" aria-hidden="true"><span class="art-description-label">ABOUT THIS PRODUCT</span><p>${esc(p.desc)}</p><span class="art-description-hint">Open details ↗</span></div>
   </div>
  </a>
  <div class="card-meta"><span class="card-app-identity"><span class="card-logo-slot"><span class="logo-monogram">${esc(p.name.slice(0,2).toUpperCase())}</span><img src="${esc(p.image)}" alt="${esc(p.name)} logo" loading="lazy" onerror="this.hidden=true"></span><span>APPLICATION</span></span><span class="available"><i></i> Available</span></div>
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
async function catalog(base="/products",items=products,title="Explore products.",description="Search the ROW.GG application collection or sort by community rating."){
 currentCatalogBase=base;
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
 const p=items.find(x=>x.slug===slug);
 if(!p){app.innerHTML='<p>Product not found. <a href="/products">Back to products</a></p>';return}
 app.innerHTML='<div class="loading-line">Loading product details…</div>';
 let reviews=[];
 if(sb){const r=await sb.from("app_reviews").select("*").eq("app_slug",slug).order("created_at",{ascending:false}).limit(50);reviews=r.data||[]}
 const names=await getNames(reviews.map(r=>r.user_id));
 const avg=reviews.length?(reviews.reduce((a,r)=>a+(Number(r.rating)||0),0)/reviews.length).toFixed(1):"—";
 const robloxLinked=Boolean(profile?.roblox_user_id&&profile?.roblox_username);
 const downloadIsPublic=PUBLIC_DOWNLOAD_BYPASS.has(p.slug);
 const downloadAction=(robloxLinked||downloadIsPublic)
  ? `<a class="btn" href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">Download</a>`
  : `<div class="download-locked"><b>🔒 Download locked</b><p>Link your Roblox account to unlock application downloads.</p><a class="btn ghost" href="/account/settings">Link Roblox account</a></div>`;
 app.innerHTML=`<section class="detail"><div class="detailart reveal">
  <div class="detail-logo-box"><span class="logo-monogram">${esc(p.name.slice(0,2).toUpperCase())}</span><img src="${esc(p.image)}" alt="${esc(p.name)} logo" onerror="this.hidden=true"></div>
  <div class="detail-glow"></div>
</div><div class="detail-info reveal"><div class="eyebrow">ROW.GG / ${slug.toUpperCase()}</div><h1>${p.name}</h1><div class="detail-rating">★ ${avg} <span>(${reviews.length} reviews)</span></div><p>${p.desc}</p><div class="product-facts"><span><i></i> Available</span><span>Version 1.0.0</span></div><h2>Official website</h2><p>Continue to the publisher's official website for product information and downloads.</p>${downloadAction}</div>
 <section class="reviews reveal"><div class="reviews-heading"><div><div class="eyebrow">Community feedback</div><h2>Ratings & reviews</h2></div><span class="review-total">${reviews.length} reviews</span></div><form class="reviewform" id="reviewform">${dropdown("rating","★★★★★ 5 stars",[{value:"5",label:"★★★★★ 5 stars"},{value:"4",label:"★★★★☆ 4 stars"},{value:"3",label:"★★★☆☆ 3 stars"},{value:"2",label:"★★☆☆☆ 2 stars"},{value:"1",label:"★☆☆☆☆ 1 star"}],"rating-dropdown")}<textarea id="reviewtext" maxlength="2000" rows="2" placeholder="Share your experience…"></textarea><button class="btn">Post review ↗</button></form><div class="review-list">${reviews.map(r=>`<div class="review"><div class="review-top"><b>★ ${Number(r.rating)||0}/5</b><span>${esc(names[r.user_id]||"ROW.GG member")}</span></div><p>${esc(r.review_text||"No comment")}</p></div>`).join("")||'<p class="muted">No reviews yet. Be the first to share your experience.</p>'}</div></section></section>`;
 wireDropdowns();
 document.querySelector("#reviewform").onsubmit=async e=>{
  e.preventDefault();if(!user){toast("Log in to post a review.");go("/log-in");return}if(!sb){toast("Supabase is not configured.");return}
  const button=e.currentTarget.querySelector("button");button.disabled=true;button.textContent="Saving…";
  const {error}=await sb.from("app_reviews").upsert({user_id:user.id,app_slug:slug,rating:+document.querySelector("#rating").value,review_text:document.querySelector("#reviewtext").value.trim()},{onConflict:"user_id,app_slug"});
  if(error){toast(error.message);button.disabled=false;button.textContent="Post review ↗";return}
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

function auth(signup){
 const displayField=signup?`<div class="field"><label for="displayname">DISPLAY NAME</label><input id="displayname" minlength="3" maxlength="20" pattern="[A-Za-z0-9_]+" placeholder="Your display name" autocomplete="nickname" required><small>3–20 characters · letters, numbers and underscores</small></div>`:"";
 app.innerHTML=`<section class="authwrap"><div class="auth reveal"><div class="auth-mark">R</div><div class="eyebrow">ROW.GG ACCOUNT</div><h1>${signup?"Create your account.":"Welcome back."}</h1><p>${signup?"Join ROW.GG to review products and chat.":"Log in to continue to ROW.GG."}</p><form id="authform">${displayField}<div class="field"><label for="email">EMAIL</label><input id="email" type="email" autocomplete="email" required></div><div class="field"><label for="password">PASSWORD</label><input id="password" type="password" minlength="8" autocomplete="${signup?"new-password":"current-password"}" required></div><button class="btn auth-submit">${signup?"Create account":"Log in"}</button><div id="formmsg" aria-live="polite"></div></form><p class="auth-switch">${signup?'Already registered? <a href="/log-in">Log in</a>':'New here? <a href="/sign-up">Create an account</a>'}</p></div></section>`;
 document.querySelector("#authform").onsubmit=async e=>{
  e.preventDefault();
  const m=document.querySelector("#formmsg"),button=e.currentTarget.querySelector("button");
  if(!sb){m.className="error";m.textContent="Supabase configuration is missing.";return}
  const username=signup?document.querySelector("#displayname").value.trim():"",email=document.querySelector("#email").value.trim(),password=document.querySelector("#password").value;
  if(signup&&!validName(username)){m.className="error";m.textContent="Display name must be 3–20 characters and use only letters, numbers or underscores.";return}
  button.disabled=true;button.textContent=signup?"Sending verification code…":"Checking login…";
  if(signup){
   const {data,error}=await sb.auth.signUp({email,password,options:{data:{username}}});
   if(error){m.className="error";m.textContent=error.message;button.disabled=false;button.textContent="Create account";return}
   if(data.session){
    await sb.auth.signOut();
    m.className="error";
    m.textContent="Email confirmation is disabled in Supabase. Enable email confirmations in Authentication settings so every new account must enter its 6-digit code.";
    button.disabled=false;button.textContent="Create account";return;
   }
   showSignupVerification(email,username);
  }else{
   const {data,error}=await sb.functions.invoke("rowgg-security",{body:{action:"login_start",email,password}});
   if(error||!data?.challenge_id){m.className="error";m.textContent=data?.error||error?.message||"Could not start email verification. Please try again.";button.disabled=false;button.textContent="Log in";return}
   showLoginVerification(email,data.challenge_id);
  }
 };
 revealElements();
}
function showLoginVerification(email,initialChallengeId){
 let challengeId=initialChallengeId;
 app.innerHTML=`<section class="authwrap"><div class="auth reveal is-visible"><div class="auth-mark">R</div><div class="eyebrow">ROW.GG EMAIL SECURITY</div><h1>Verify your <span class="gradient">login.</span></h1><p>We sent a 6-digit verification code to <strong>${esc(email)}</strong>. Enter it to finish signing in.</p><form id="login-otp-form"><div class="field"><label for="login-otp">VERIFICATION CODE</label><input id="login-otp" type="text" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" minlength="6" placeholder="000000" required></div><button class="btn auth-submit" type="submit">Verify and log in</button><div id="login-otp-message" aria-live="polite"></div></form><p class="auth-switch"><button class="text-link" id="login-resend-otp" type="button">Resend code</button> · <a href="/log-in">Cancel</a></p></div></section>`;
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
 resendButton.onclick=async()=>{
  resendButton.disabled=true;resendButton.textContent="Sending…";message.textContent="";
  const {data,error}=await sb.functions.invoke("rowgg-security",{body:{action:"login_resend",challenge_id:challengeId}});
  if(error||!data?.challenge_id){message.className="error";message.textContent=data?.error||error?.message||"Could not resend the code.";resendButton.disabled=false;resendButton.textContent="Resend code";return}
  challengeId=data.challenge_id;input.value="";message.className="message";message.textContent="A new verification code has been sent.";
  resendButton.textContent="Resend code";setTimeout(()=>{resendButton.disabled=false},30000);
 };
}
function showSignupVerification(email,username){
 app.innerHTML=`<section class="authwrap"><div class="auth reveal is-visible"><div class="auth-mark">R</div><div class="eyebrow">ROW.GG EMAIL SECURITY</div><h1>Check your <span class="gradient">inbox.</span></h1><p>We sent a 6-digit verification code to <strong>${esc(email)}</strong>. Enter it below to finish creating your account.</p><form id="otpform"><div class="field"><label for="signup-otp">VERIFICATION CODE</label><input id="signup-otp" type="text" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" minlength="6" placeholder="000000" required></div><button class="btn auth-submit" type="submit">Verify email</button><div id="otpmsg" aria-live="polite"></div></form><p class="auth-switch"><button class="text-link" id="resend-otp" type="button">Resend code</button> · <a href="/sign-up">Start over</a></p></div></section>`;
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
  const {error}=await sb.auth.resend({type:"signup",email});
  if(error){message.className="error";message.textContent=error.message;resendButton.disabled=false;resendButton.textContent="Resend code";return}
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
 const {data,error}=await sb.functions.invoke("rowgg-security",{body:{action:"settings_start",operation,value}});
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
  const {data,error}=await sb.functions.invoke("rowgg-security",{body:{action:"settings_resend",challenge_id:challengeId}});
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
function showRobloxConnectModal(){
 if(!sb||!user){toast("Please log in first.");return}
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
   const result=await sb.functions.invoke("roblox-profile-verify",{body:{action:"verify",challenge_id:data.challenge_id}});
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
 document.querySelector("#edit-discord").onclick=()=>{
  if(discordLinked){showDiscordDisconnectModal();return}
  const button=document.querySelector("#edit-discord");
  button.disabled=true;button.textContent="Connecting…";
  sb.functions.invoke("discord-oauth",{body:{action:"start"}}).then(result=>{
   if(result.error||!result.data?.authorization_url){toast(result.data?.error||result.error?.message||"Could not start Discord authorization.");button.disabled=false;button.textContent="Connect";return}
   location.assign(result.data.authorization_url);
  });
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

const arcadeList=[["mines","💣","Mines","Reveal tiles and collect your score before hitting a mine."],["bet","🎰","Bet","One roll button. Three symbols. Score for matching symbols."],["wheel","🎡","Lucky Wheel","Spin for a free arcade challenge."],["ttt","❌","Tic-Tac-Toe","Find an online opponent and play a live match."],["crash","🚀","Crash Simulator","Watch the rocket cross the screen and dodge its randomized crash."]];
let arcadeScore=0,arcadeNow="",arcadeLobby=null,arcadeRoom=null,arcadePlayerId="";
function offersPage(){
 const tabs='<div class="arcade-tabs"><a class="active" href="/Minigames">Offers</a><a href="/Minigames/shop">Shop</a></div>';
 const card=(name,kind,mark,desc,cls)=>'<article class="offer-provider-card '+cls+'"><div class="offer-card-top"><span class="offer-provider-kind">'+kind+'</span><span class="offer-status">COMING SOON</span></div><div class="offer-brand-mark">'+mark+'</div><h3>'+name+'</h3><p>'+desc+'</p></article>';
 return '<section class="catalog minigames-page offers-page"><div class="arcade-page-top">'+tabs+'</div><div class="offers-intro"><div><div class="eyebrow"><span class="pulse-dot"></span> ROW.GG REWARDS</div><h1>Earn rewards.<br><span class="gradient">Your way.</span></h1><p>Explore offerwalls, surveys and social tasks. Complete eligible activities to earn ROW.GG rewards.</p><div class="minigames-hero-tags"><span>OFFERWALLS</span><span>SURVEYS</span><span>SOCIAL TASKS</span></div><div class="rc-wallet-card"><div class="rc-wallet-icon">◈</div><div class="rc-wallet-copy"><span>YOUR ROW COINS</span><strong id="rc-balance-value">'+(user?"Loading...":"Sign in to view")+'</strong><small>Available account balance</small></div><span class="rc-wallet-label">RC WALLET</span></div></div><div class="offers-hero-art"><div class="offers-orbit"></div><div class="offers-hero-core">✦</div><span class="offers-float offers-float-one">＋ RC</span><span class="offers-float offers-float-two">★</span></div></div><div class="offers-notice"><span class="offers-notice-icon">ⓘ</span><div><strong>Offer providers are being prepared</strong><p>Offerwalls may include sponsored app activities and milestones. Surveys are optional research questionnaires with eligibility requirements. Social tasks may include community follows or subscriptions. Provider availability and rewards will be shown only after verified integrations are enabled.</p></div></div><section class="offers-category"><div class="offers-section-heading"><div><div class="eyebrow">DISCOVER & EARN</div><h2>Offerwalls</h2><p>Sponsored activities, app offers and eligible milestones.</p></div><span class="offers-count">04 PROVIDERS</span></div><div class="offers-grid">'+card("TOROX","OFFERWALL","T","Explore sponsored activities and partner offers.","offer-torox")+card("lootably","OFFERWALL","✦","Browse partner campaigns and eligible activities.","offer-lootably")+card("ayeT-Studios","OFFERWALL","AY","Discover mobile and web offer campaigns.","offer-ayet")+card("timewall","OFFERWALL","time","Explore partner tasks and timed activities.","offer-timewall")+'</div></section><section class="offers-category"><div class="offers-section-heading"><div><div class="eyebrow">SHARE YOUR OPINION</div><h2>Surveys</h2><p>Research questionnaires; each survey has its own eligibility rules.</p></div><span class="offers-count">03 PROVIDERS</span></div><div class="offers-grid offers-grid-three">'+card("CPX RESEARCH","SURVEYS","◒","Answer research surveys when you meet the study requirements.","offer-cpx")+card("Prime Surveys","SURVEYS","P","Participate in available market research questionnaires.","offer-prime")+card("polltastic","SURVEYS","✓","Share feedback through survey opportunities.","offer-polltastic")+'</div></section><section class="offers-category"><div class="offers-section-heading"><div><div class="eyebrow">COMMUNITY TASKS</div><h2>Socials</h2><p>Community activities from ROW.GG social channels.</p></div><span class="offers-count">03 TASKS</span></div><div class="offers-grid offers-grid-three">'+card("YouTube","SOCIAL TASK","▶","Community video and channel activities.","offer-youtube")+card("Instagram","SOCIAL TASK","◎","Community updates and social activities.","offer-instagram")+card("Discord","SOCIAL TASK","◉","ROW.GG community activities and announcements.","offer-discord")+'</div></section><p class="minigames-footnote">Live offers, completion verification and RC payouts are not active until provider integrations are configured and tested.</p></section>';
}
function initOffers(){loadWalletBalance()}

function arcadePage(shop){
 const tabs='<div class="arcade-tabs"><a href="/Minigames">Offers</a><a class="'+(shop?"active":"")+'" href="/Minigames/shop">Shop</a></div>';
 if(shop)return '<section class="catalog minigames-page"><div class="arcade-page-top">'+tabs+'</div><div class="minigames-hero"><div><div class="eyebrow">ROW.GG ARCADE / SHOP</div><h1>Upgrade your<br><span class="gradient">arcade style.</span></h1><p>Fixed cosmetic products for your arcade profile. Each item is described before selection.</p><div class="minigames-hero-tags"><span>COSMETICS</span><span>FIXED ITEMS</span><span>NO RANDOM PAID REWARDS</span></div></div><div class="arcade-hero-art"><div class="arcade-orbit"></div><div class="arcade-core">🛍️</div></div></div><div class="minigames-section-head"><div><div class="eyebrow">ARCADE COLLECTION</div><h2>Featured <span class="gradient">products.</span></h2></div></div><div class="arcade-shop-grid"><article class="arcade-product-card"><div class="arcade-product-art scratch-product-art"><span>✦</span><b>SCRATCH</b><small>PROFILE THEME</small></div><div class="arcade-product-info"><span class="minigame-type">COSMETIC THEME</span><h3>Scratch Card</h3><p>A fixed scratch-card inspired profile and game-table theme. It does not reveal random rewards.</p><button class="mini-primary" data-shop-preview="scratch">Preview product</button></div></article><article class="arcade-product-card"><div class="arcade-product-art mystery-product-art"><span>◇</span><b>MYSTERY</b><small>PROFILE THEME</small></div><div class="arcade-product-info"><span class="minigame-type">COSMETIC THEME</span><h3>Mystery Box</h3><p>A fixed mystery-box inspired profile and game-table theme. The cosmetic is shown before selection.</p><button class="mini-primary" data-shop-preview="mystery">Preview product</button></div></article></div><p class="minigames-footnote">Product previews only. No checkout or RC purchases are enabled.</p></section>';
 return '<section class="catalog minigames-page"><div class="arcade-page-top">'+tabs+'</div><div class="minigames-hero"><div><div class="eyebrow"><span class="pulse-dot"></span> ROW.GG ARCADE</div><h1>Pick a game.<br><span class="gradient">Beat your score.</span></h1><p>Choose a challenge, play instantly and build your arcade score.</p><div class="minigames-hero-tags"><span>5 GAMES</span><span>FREE TO PLAY</span><span>DESKTOP + MOBILE</span></div></div><div class="arcade-hero-art"><div class="arcade-orbit"></div><div class="arcade-core">🎮</div><span class="arcade-float">🏆</span></div></div><div class="minigames-section-head"><div><div class="eyebrow">THE GAME LIBRARY</div><h2>Choose your <span class="gradient">challenge.</span></h2><p>Play instantly, right here on ROW.GG.</p></div><div class="arcade-score-card"><span>ARCADE SCORE</span><b id="arcade-score">0</b><small>Points earned this visit</small></div></div><div class="minigames-grid">'+arcadeList.map((g,i)=>'<article class="minigame-card"><div class="minigame-card-top"><div class="minigame-icon">'+g[1]+'</div><span class="minigame-number">0'+(i+1)+'</span></div><div class="minigame-type">ARCADE GAME</div><h3>'+g[2]+'</h3><p>'+g[3]+'</p><button class="minigame-play" data-arcade="'+g[0]+'">Play now ↗</button></article>').join("")+'</div><section class="mini-arena" id="mini-arena" hidden></section><p class="minigames-footnote">Arcade points are score-only. No wagers, paid entries or cash prizes.</p></section>';
}
function arcadeAdd(n){arcadeScore+=n;const e=document.querySelector("#arcade-score");if(e)e.textContent=arcadeScore}
function arcadeStart(id){
 arcadeNow=id;const a=document.querySelector("#mini-arena");if(!a)return;a.hidden=false;
 const g=arcadeList.find(x=>x[0]===id);let h='<div class="mini-game-head"><div class="mini-game-title-icon">'+g[1]+'</div><div><div class="eyebrow">ROW.GG ARCADE</div><h2>'+g[2]+'</h2></div><button class="mini-back" data-act="back">← All games</button></div>';
 if(id==="mines"){let bombs=[];while(bombs.length<5){let n=Math.floor(Math.random()*25);if(!bombs.includes(n))bombs.push(n)}window.arcadeM={bombs,safe:[],done:false,mult:1};h+='<div class="mine-game-layout"><div><p class="mini-help">Each safe tile raises your score multiplier. Collect your points before finding a mine.</p><div class="mine-board">'+Array.from({length:25},(_,i)=>'<button class="mine-tile" data-mine="'+i+'">?</button>').join("")+'</div><p class="mini-help" id="mini-msg">Safe tiles: 0 / 20</p></div><aside class="arcade-control-panel"><span>ROUND MULTIPLIER</span><b id="mine-mult">1.00×</b><small>Available score</small><strong id="mine-points">0 pts</strong><button class="mini-primary" data-act="mine-claim" disabled>Collect score</button><button class="mini-secondary" data-act="mine-new">New round</button><p>Score only. No RC is used.</p></aside></div>'}
 if(id==="bet"){window.arcadeR={done:false};h+='<p class="mini-help">Press once to roll all three symbols. Match two or three to earn points.</p><div class="reel-board arcade-reels"><div class="reel" id="reel0">❔</div><div class="reel" id="reel1">❔</div><div class="reel" id="reel2">❔</div></div><div class="reel-actions"><button class="mini-primary arcade-roll" data-act="roll">ROLL</button></div><p class="mini-help" id="mini-msg">Ready when you are.</p>'}
 if(id==="wheel")h+='<div class="challenge-wheel" id="wheel">🎡</div><button class="mini-primary mini-spin" data-act="spin">SPIN</button><div class="mini-result" id="mini-result">Spin to choose a free challenge.</div>';
 if(id==="ttt")h+='<div class="online-ttt"><p class="mini-help">Find another ROW.GG player and play a live online match.</p><button class="mini-primary" data-act="ttt-find">Find online match</button><p class="mini-help" id="ttt-status">Not connected to a match.</p><div id="ttt-match" hidden><div class="ttt-player-row"><span id="ttt-x-name">Player X</span><b id="ttt-turn">X goes first</b><span id="ttt-o-name">Player O</span></div><div class="ttt-board">'+Array.from({length:9},(_,i)=>'<button class="ttt-cell" data-ttt="'+i+'" disabled></button>').join("")+'</div><p class="mini-help" id="ttt-message">Waiting for match…</p><button class="mini-secondary" data-act="ttt-leave">Leave match</button></div></div>';
 if(id==="crash")h+='<div class="crash-game-layout"><div><p class="mini-help">The rocket flies from right to left. Choose a lane before the randomized crash point.</p><div class="crash-track" id="crash-track"><div class="crash-track-line"></div><span class="crash-rocket">🚀</span><span class="crash-explosion">💥</span></div><div class="rocket-lanes">'+["LEFT","MIDDLE","RIGHT"].map((x,i)=>'<button class="rocket-lane" data-lane="'+i+'">'+x+'</button>').join("")+'</div><p class="mini-help" id="mini-msg">Choose a lane, then launch.</p><button class="mini-primary crash-launch" data-act="crash-launch">LAUNCH ROCKET</button></div><aside class="arcade-control-panel"><span>ARCADE SCORE</span><b id="crash-score">0</b><small>Points earned this visit</small><p>Survive a run to earn points. No wager or cash-out.</p></aside></div>';
 a.innerHTML=h;a.scrollIntoView({behavior:"smooth",block:"start"});
}
function arcadeMineClaim(){const s=window.arcadeM;if(!s||s.done||!s.safe.length)return;const pts=Math.floor(s.safe.length*s.mult*2);s.done=true;arcadeAdd(pts);document.querySelector("#mine-points").textContent=pts+" pts collected";document.querySelector("#mini-msg").textContent="Score collected! +"+pts+" points.";document.querySelector('[data-act="mine-claim"]').disabled=true;document.querySelectorAll("[data-mine]").forEach(x=>x.disabled=true)}
async function arcadeTttLeave(){if(arcadeRoom&&sb){await sb.removeChannel(arcadeRoom);arcadeRoom=null}if(arcadeLobby&&sb){await sb.removeChannel(arcadeLobby);arcadeLobby=null}window.arcadeT=null;const m=document.querySelector("#ttt-match");if(m)m.hidden=true;const st=document.querySelector("#ttt-status");if(st)st.textContent="You left the match."}
function arcadeTttMove(i,mark){const s=window.arcadeT;if(!s||s.done||s.board[i])return;s.board[i]=mark;const cells=document.querySelectorAll(".ttt-cell");cells[i].textContent=mark;cells[i].disabled=true;cells[i].classList.add(mark==="X"?"ttt-x":"ttt-o");const lines=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]],win=lines.find(l=>l.every(n=>s.board[n]===mark));if(win){s.done=true;document.querySelector("#ttt-message").textContent=mark+" wins!";win.forEach(n=>cells[n].classList.add("ttt-win"));if(mark===s.mark)arcadeAdd(10);cells.forEach(x=>x.disabled=true)}else if(s.board.every(Boolean)){s.done=true;document.querySelector("#ttt-message").textContent="It's a draw.";cells.forEach(x=>x.disabled=true)}else{s.turn=mark==="X"?"O":"X";document.querySelector("#ttt-turn").textContent=s.turn+" goes next";document.querySelector("#ttt-message").textContent=s.turn===s.mark?"Your turn.":"Opponent's turn.";cells.forEach((x,n)=>x.disabled=Boolean(s.board[n])||s.turn!==s.mark)}}
async function arcadeTttJoin(payload){if(!sb||!payload.players.some(p=>p.id===arcadePlayerId))return;if(arcadeLobby){await sb.removeChannel(arcadeLobby);arcadeLobby=null}const opponent=payload.players.find(p=>p.id!==arcadePlayerId),mark=payload.host===arcadePlayerId?"X":"O";window.arcadeT={board:Array(9).fill(""),turn:"X",mark,done:false};document.querySelector("#ttt-match").hidden=false;document.querySelector("#ttt-x-name").textContent=(mark==="X"?"You":"Opponent")+" · X";document.querySelector("#ttt-o-name").textContent=(mark==="O"?"You":(opponent?.name||"Opponent"))+" · O";document.querySelector("#ttt-status").textContent="Match connected.";const room=sb.channel("rowgg-ttt-"+payload.room,{config:{broadcast:{self:false}}});room.on("broadcast",{event:"move"},({payload:m})=>{if(m&&m.player!==arcadePlayerId)arcadeTttMove(m.index,m.mark)});room.on("broadcast",{event:"leave"},()=>{document.querySelector("#ttt-message").textContent="Opponent left the match."});room.subscribe(status=>{if(status==="SUBSCRIBED")arcadeRoom=room});document.querySelectorAll(".ttt-cell").forEach((cell,i)=>{cell.disabled=mark!=="X";cell.onclick=()=>{const s=window.arcadeT;if(!s||s.done||s.turn!==s.mark||s.board[i])return;arcadeTttMove(i,mark);room.send({type:"broadcast",event:"move",payload:{player:arcadePlayerId,index:i,mark}})}})}
async function arcadeTttFind(){if(!sb){document.querySelector("#ttt-status").textContent="Online matches need the ROW.GG Supabase connection.";return}await arcadeTttLeave();arcadePlayerId=(user&&user.id)||"guest-"+Math.random().toString(36).slice(2);document.querySelector("#ttt-status").textContent="Searching for another player…";const lobby=sb.channel("rowgg-ttt-lobby",{config:{presence:{key:arcadePlayerId},broadcast:{self:false}}});lobby.on("presence",{event:"sync"},async()=>{if(arcadeLobby!==lobby)return;const peers=Object.values(lobby.presenceState()).flat().filter(p=>p&&p.id&&p.id!==arcadePlayerId);if(peers.length&&arcadePlayerId<peers[0].id){const other=peers[0],payload={room:[arcadePlayerId,other.id].sort().join("-").replace(/[^a-zA-Z0-9-]/g,"").slice(0,70),players:[{id:arcadePlayerId,name:displayName()},{id:other.id,name:other.name||"ROW.GG player"}],host:arcadePlayerId};await lobby.send({type:"broadcast",event:"match",payload});arcadeTttJoin(payload)}});lobby.on("broadcast",{event:"match"},({payload})=>arcadeTttJoin(payload));lobby.subscribe(async status=>{if(status==="SUBSCRIBED"){arcadeLobby=lobby;await lobby.track({id:arcadePlayerId,name:displayName()})}})}
function arcadeHandle(e){const b=e.target.closest("button");if(!b)return;
 if(b.dataset.arcade){arcadeStart(b.dataset.arcade);return}
 if(b.dataset.shopPreview){toast("Cosmetic preview selected. Shop checkout is not enabled.");return}
 if(b.dataset.act==="back"){arcadeTttLeave();const a=document.querySelector("#mini-arena");a.hidden=true;a.innerHTML="";return}
 if(b.dataset.act==="mine-new"){arcadeStart("mines");return}
 if(b.dataset.act==="mine-claim"){arcadeMineClaim();return}
 if(b.dataset.act==="roll"){const s=window.arcadeR;if(!s||s.done)return;s.done=true;const symbols=["🍒","🍋","🍇","⭐","💎","7️⃣"],v=Array.from({length:3},()=>symbols[Math.floor(Math.random()*symbols.length)]);v.forEach((x,i)=>document.querySelector("#reel"+i).textContent=x);const counts=v.reduce((o,x)=>(o[x]=(o[x]||0)+1,o),{}),m=Math.max(...Object.values(counts)),pts=m===3?30:m===2?10:0;document.querySelector("#mini-msg").textContent=m===3?"Triple match! +30 points.":m===2?"Pair match! +10 points.":"No match. Try another round.";arcadeAdd(pts);b.disabled=true;return}
 if(b.dataset.act==="spin"){const opts=["Reveal five safe Mines tiles","Roll three matching symbols","Win an online Tic-Tac-Toe match","Dodge a Crash Simulator run"],w=document.querySelector("#wheel");w.classList.remove("wheel-spin");void w.offsetWidth;w.classList.add("wheel-spin");b.disabled=true;setTimeout(()=>{const r=document.querySelector("#mini-result");if(r)r.textContent="Your challenge: "+opts[Math.floor(Math.random()*opts.length)];b.disabled=false},1100);return}
 if(b.dataset.act==="ttt-find"){arcadeTttFind();return}if(b.dataset.act==="ttt-leave"){arcadeTttLeave();return}
 if(b.dataset.ttt!==undefined){const s=window.arcadeT,i=+b.dataset.ttt;if(!s||s.done||s.turn!==s.mark||s.board[i])return;arcadeTttMove(i,s.mark);arcadeRoom?.send({type:"broadcast",event:"move",payload:{player:arcadePlayerId,index:i,mark:s.mark}});return}
 if(b.dataset.mine!==undefined){const s=window.arcadeM,i=+b.dataset.mine;if(!s||s.done||s.safe.includes(i))return;if(s.bombs.includes(i)){s.done=true;b.textContent="💣";b.classList.add("mine-bomb");document.querySelectorAll(".mine-tile").forEach((x,j)=>{if(s.bombs.includes(j))x.textContent="💣";x.disabled=true});document.querySelector("#mini-msg").textContent="Mine found. Uncollected round points are lost.";document.querySelector('[data-act="mine-claim"]').disabled=true;return}s.safe.push(i);s.mult*=1.5;b.textContent="✦";b.classList.add("mine-safe");document.querySelector("#mine-mult").textContent=s.mult.toFixed(2)+"×";document.querySelector("#mine-points").textContent=Math.floor(s.safe.length*s.mult*2)+" pts";document.querySelector("#mini-msg").textContent="Safe tile! Collect now or reveal another.";document.querySelector('[data-act="mine-claim"]').disabled=false;return}
 if(b.dataset.lane!==undefined){const s=window.arcadeC;if(!s||!s.running)return;s.choice=+b.dataset.lane;document.querySelectorAll("[data-lane]").forEach(x=>x.classList.toggle("active",x===b));document.querySelector("#mini-msg").textContent="Lane selected. Wait for the rocket…";return}
 if(b.dataset.act==="crash-launch"){if(window.arcadeC?.running)return;window.arcadeC={running:true,choice:null};const track=document.querySelector("#crash-track"),launch=document.querySelector(".crash-launch");track.classList.remove("crash-running","crash-boom");void track.offsetWidth;track.classList.add("crash-running");document.querySelectorAll("[data-lane]").forEach(x=>{x.disabled=false;x.classList.remove("active")});launch.disabled=true;const crashLane=Math.floor(Math.random()*3),delay=2200+Math.floor(Math.random()*1800),crashRight=18+Math.random()*68,rocket=document.querySelector(".crash-rocket"),boom=document.querySelector(".crash-explosion");track.style.setProperty("--crash-duration",delay+"ms");track.style.setProperty("--crash-right",crashRight+"%");rocket.style.top=(18+crashLane*32)+"%";boom.style.top=(18+crashLane*32)+"%";boom.style.left=crashRight+"%";setTimeout(()=>{const s=window.arcadeC;if(!s||!s.running)return;s.running=false;track.classList.remove("crash-running");track.classList.add("crash-boom");if(s.choice!==null&&s.choice!==crashLane){arcadeAdd(20);document.querySelector("#crash-score").textContent=arcadeScore;document.querySelector("#mini-msg").textContent="Perfect dodge! +20 arcade points."}else document.querySelector("#mini-msg").textContent=s.choice===null?"Rocket crashed before you chose a lane. Try again.":"Crash! The rocket hit your lane. Try again.";launch.disabled=false},delay);return}
}
function initArcade(){app.querySelectorAll("[data-arcade]").forEach(b=>b.addEventListener("click",()=>arcadeStart(b.dataset.arcade)));const a=document.querySelector("#mini-arena");if(a)a.addEventListener("click",arcadeHandle);const shop=document.querySelector(".arcade-shop-grid");if(shop)shop.addEventListener("click",arcadeHandle)}

async function render() {
  const p = location.pathname.replace(/\/+$/, "") || "/";
  const lower = p.toLowerCase();
  const rootCatalog = lower === "/products" || lower.startsWith("/products/");
  const robloxCatalog = lower === "/roblox/products" || lower.startsWith("/roblox/products/");
  const detailPage = lower.startsWith("/products/") || lower.startsWith("/roblox/products/");

  if ((rootCatalog || robloxCatalog) && !user) {
    requireLogin(p);
    return;
  }
  if (user && (lower === "/log-in" || lower === "/sign-up")) {
    location.replace(getLoginDestination());
    return;
  }

  if (p === "/") {
    app.innerHTML = home();
  } else if (lower === "/products") {
    await catalog("/products", products, "Explore <span class='gradient'>all apps.</span>", "Browse every application available across ROW.GG games.");
  } else if (lower === "/roblox/products") {
    await catalog("/Roblox/products", robloxProducts, "Roblox <span class='gradient'>applications.</span>", "Explore applications for the Roblox community.");
  } else if (lower === "/free-fire/products") {
    app.innerHTML = '<section class="catalog empty-catalog"><div class="eyebrow">Free Fire collection</div><h1>Free Fire <span class="gradient">applications.</span></h1><div class="game-empty-state">Sorry, there are no applications available.</div></section>';
  } else if (detailPage) {
    await detail(p.split("/").pop(), robloxCatalog ? "/Roblox/products" : "/products", robloxCatalog ? robloxProducts : products);
  } else if (lower === "/minigames") {
    app.innerHTML = offersPage();
    initOffers();
  } else if (lower === "/minigames/shop") {
    app.innerHTML = arcadePage(true);
    initArcade();
  } else if (lower === "/privacy") {
    policyPage("privacy");
  } else if (lower === "/terms") {
    policyPage("terms");
  } else if (lower === "/faq") {
    app.innerHTML = '<section class="catalog faq-page"><div class="eyebrow">Help center</div><h1>Frequently asked <span class="gradient">questions.</span></h1><article class="faq-item"><h2>What is ROW.GG?</h2><p>ROW.GG is a community website for discovering applications, reading reviews and chatting with other members.</p></article><article class="faq-item"><h2>How do I browse applications?</h2><p>Open Products to browse the application collection, or visit Minigames to explore rewards and the shop.</p></article><article class="faq-item"><h2>Do I need an account?</h2><p>Sign in to access product pages, post reviews and use community features.</p></article><article class="faq-item"><h2>Why does Free Fire have no applications yet?</h2><p>The Free Fire collection is not available yet. Check back later for updates.</p></article></section>';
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
 const {error}=await sb.from("chat_messages").insert({user_id:user.id,message:"[ROWMEDIA]"+JSON.stringify({url,type,caption})});
 if(error)toast(error.message);
}
async function uploadChatFile(file){
 if(!sb||!user){toast("Log in to upload media.");return}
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
  const {error}=await sb.from("chat_messages").insert({user_id:user.id,message});
  if(error)toast(error.message);else input.value="";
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
document.querySelector("#sidebar-minigames").onclick = () => { closeSiteMenu(); history.pushState({}, "", "/Minigames"); render(); };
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
if(sb)sb.auth.onAuthStateChange(async(_e,s)=>{user=s?.user||null;profile=null;if(user)await loadProfile();navRender();chatStarted=false});
refresh().then(async()=>{await handleRobloxReturn();await handleDiscordReturn();render()});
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
