(() => {
  const C = window.ROW_CONFIG || {};
  const client = window.supabase && C.url && C.key
    ? window.supabase.createClient(C.url, C.key, { auth: { persistSession: true, autoRefreshToken: true } })
    : null;
  const fn = "roclips-quests";
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  let loaded = null;
  let pairingCode = null;

  function page() {
    return `<section class="catalog minigames-page rowgg-quests-page">
      <div class="arcade-page-top"><div class="arcade-tabs"><a class="active" href="/Minigames">Quests</a><a href="/Minigames/shop">Shop</a></div></div>
      <div class="rq-hero">
        <div><div class="eyebrow"><span class="pulse-dot"></span> ROW.GG REWARDS</div>
          <h1>Play. Capture.<br><span class="gradient">Earn RC.</span></h1>
          <p>Complete original ROW.GG quests using ROCLIPS. Your progress syncs from your linked desktop app.</p>
          <div class="rq-tags"><span>DAILY CHALLENGES</span><span>ROCLIPS TASKS</span><span>RC REWARDS</span></div>
        </div>
        <div class="rc-wallet-card"><div class="rc-wallet-icon">◈</div><div class="rc-wallet-copy"><span>YOUR ROW COINS</span><strong id="rq-balance">Loading…</strong><small>Available account balance</small></div><span class="rc-wallet-label">RC WALLET</span></div>
      </div>
      <div id="rq-content"><div class="rq-loading">Loading your quests…</div></div>
    </section>`;
  }

  async function invoke(body) {
    const { data, error } = await client.functions.invoke(fn, { body });
    if (error) throw new Error(data?.error || error.message || "Quest service is unavailable.");
    if (data?.error) throw new Error(data.error);
    return data;
  }

  async function init() {
    const content = document.querySelector("#rq-content");
    if (!client) { content.innerHTML = '<div class="rq-panel">ROW.GG connection is not configured.</div>'; return; }
    const { data: { session } } = await client.auth.getSession();
    if (!session) {
      content.innerHTML = '<div class="rq-panel rq-login"><h2>Sign in to earn RC</h2><p>Log in to connect ROCLIPS, track quest progress and receive rewards.</p><a class="rq-primary" href="/log-in?next=%2FMinigames">Log in to ROW.GG</a></div>';
      document.querySelector("#rq-balance").textContent = "Sign in to view";
      return;
    }
    await refresh();
  }

  async function refresh() {
    const content = document.querySelector("#rq-content");
    content.innerHTML = '<div class="rq-loading">Syncing quest progress…</div>';
    try {
      const [data, wallet] = await Promise.all([
        invoke({ action: "list_quests" }),
        client.from("rowgg_wallets").select("balance").maybeSingle()
      ]);
      loaded = data;
      document.querySelector("#rq-balance").textContent = Number(wallet.data?.balance || 0).toLocaleString() + " RC";
      renderData();
    } catch (error) {
      content.innerHTML = '<div class="rq-panel rq-error">' + esc(error.message) + '<button class="rq-secondary" id="rq-retry">Try again</button></div>';
      document.querySelector("#rq-retry")?.addEventListener("click", refresh);
    }
  }

  function renderData() {
    const content = document.querySelector("#rq-content");
    const quests = loaded?.quests || [];
    const devices = loaded?.devices || [];
    const cards = quests.map(q => {
      const pct = Math.min(100, Math.round((q.progress / q.target_count) * 100));
      const status = q.claimed ? '<span class="rq-status rq-done">REWARDED</span>' : q.completed ? '<span class="rq-status rq-ready">COMPLETED</span>' : '<span class="rq-status">IN PROGRESS</span>';
      return `<article class="rq-card">
        <div class="rq-card-top"><span class="rq-category">${esc(q.category)}</span>${status}</div>
        <div class="rq-card-icon">${q.event_type === "screenshot_saved" ? "▧" : q.event_type === "clip_saved" ? "▶" : "◷"}</div>
        <h3>${esc(q.title)}</h3><p>${esc(q.description)}</p>
        <div class="rq-progress-meta"><span>Progress</span><strong>${q.progress}/${q.target_count}</strong></div>
        <div class="rq-progress"><span style="width:${pct}%"></span></div>
        <div class="rq-card-bottom"><span class="rq-period">${esc(q.period)} quest</span><strong>+ ${Number(q.reward_rc).toLocaleString()} RC</strong></div>
      </article>`;
    }).join("");
    const deviceRows = devices.length ? devices.map(d => `<div class="rq-device"><span class="rq-device-dot"></span><div><strong>${esc(d.device_name || "ROCLIPS PC")}</strong><small>Connected · last sync ${esc(new Date(d.last_seen_at).toLocaleString())}</small></div></div>`).join("") : '<p class="rq-muted">No ROCLIPS PC is connected yet. Connect the desktop app to start tracking screenshot and clip quests.</p>';
    content.innerHTML = `
      <section class="rq-connect">
        <div class="rq-connect-copy"><div class="eyebrow">DESKTOP CONNECTION</div><h2>Connect your ROCLIPS app</h2><p>Generate a one-time code here, then enter it in ROCLIPS → Settings → ROW.GG Rewards. The code expires after 10 minutes.</p>
          <button class="rq-primary" id="rq-generate">Generate connection code</button>
          <div id="rq-code-wrap" class="rq-code-wrap" hidden><span>YOUR ONE-TIME CODE</span><strong id="rq-code"></strong><button class="rq-secondary" id="rq-copy">Copy code</button><small>Keep this code private. It can only be used once.</small></div>
        </div>
        <div class="rq-devices"><div class="rq-device-heading">LINKED DEVICES <span>${devices.length}</span></div>${deviceRows}</div>
      </section>
      <div class="rq-section-heading"><div><div class="eyebrow">EARN YOUR RC</div><h2>Your quests</h2><p>Progress updates when ROCLIPS syncs a successful capture.</p></div><button class="rq-secondary" id="rq-refresh">↻ Refresh</button></div>
      <div class="rq-grid">${cards || '<div class="rq-panel">No active quests are available right now.</div>'}</div>
      <p class="rq-footnote">Quest progress is tied to your ROW.GG account and linked ROCLIPS installation. Reinstalling the app or clearing its local app data may require reconnecting.</p>`;
    document.querySelector("#rq-generate").addEventListener("click", generateCode);
    document.querySelector("#rq-refresh").addEventListener("click", refresh);
  }

  async function generateCode() {
    const button = document.querySelector("#rq-generate");
    button.disabled = true; button.textContent = "Generating…";
    try {
      const result = await invoke({ action: "create_pairing_code" });
      pairingCode = result.code;
      document.querySelector("#rq-code").textContent = pairingCode;
      document.querySelector("#rq-code-wrap").hidden = false;
      document.querySelector("#rq-copy").onclick = async () => {
        try { await navigator.clipboard.writeText(pairingCode); document.querySelector("#rq-copy").textContent = "Copied"; }
        catch { document.querySelector("#rq-copy").textContent = "Select the code above"; }
      };
      button.textContent = "Generate a new code";
    } catch (error) { button.textContent = "Generate connection code"; alert(error.message); }
    finally { button.disabled = false; }
  }

  window.ROWQuests = { page, init };
})();