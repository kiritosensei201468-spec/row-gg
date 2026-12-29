// ROW.GG Command Panel UI and section renderers.
const panelSections = [
  ["users","User Management","Search members, inspect account details and linked accounts."],
  ["quests","Quest Management","Add, edit and manage quests and RC rewards."],
  ["products","Product Management","Add, edit and manage products."],
  ["roles","Role Management","Manage staff roles and permissions."],
  ["logs","Activity Logs","View staff actions and management history."],
  ["commands","Commands","Rain, Giveaway and Announce."],
  ["ai","ROW AI","Configure AI providers, models and usage limits."]
];
const panelIcons = {
 users:'<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M16 5a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 5v1"/>',
 quests:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h4"/>',
 products:'<path d="m12 3 9 5v9l-9 5-9-5V8zM3 8l9 5 9-5M12 13v9"/>',
 roles:'<path d="m12 3 8 3v6c0 5-4 8-8 10-4-2-8-5-8-10V6z"/>',
 logs:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
 commands:'<path d="m4 7 6 5-6 5m9 1h7"/>',
 ai:'<path d="M12 3a7 7 0 0 0-7 7v2a3 3 0 0 0 3 3h1v-5H7a5 5 0 0 1 10 0h-2v5h1a3 3 0 0 0 3-3v-2a7 7 0 0 0-7-7Z"/><path d="M9 20h6"/>'
};
function panelRole(user){
 const role=String(user?.app_metadata?.rowgg_role||"").toLowerCase();
 return role==="owner"?"Owner":role==="administrator"?"Administrator":"";
}
function panelIcon(key){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+panelIcons[key]+'</svg>'}

function panelQuestsPage(role){
 return '<section class="cp-shell" id="cp-quests"><a class="cp-back" href="/command-panel">← Command Panel</a>'+
 '<div class="cp-heading"><div><h1>Quest Management</h1><p>Create and manage ROW.GG and ROCLIPS quests and RC rewards.</p></div><span class="cp-role">'+role+'</span></div>'+
 '<div class="cp-quest-toolbar"><label class="cp-search-wrap"><span>⌕</span><input id="cp-quest-search" type="search" maxlength="80" placeholder="Search quests by title, ID or event…" autocomplete="off"></label>'+
 '<button class="cp-refresh" id="cp-quest-refresh" type="button">↻ Refresh</button><button class="cp-quest-add" id="cp-quest-add" type="button">＋ Add quest</button></div>'+
 '<div class="cp-quest-filters"><select id="cp-quest-category"><option value="">All categories</option></select><select id="cp-quest-status"><option value="">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option></select><span id="cp-quest-count">Loading quests…</span></div>'+
 '<div class="cp-quest-list" id="cp-quest-list"><div class="cp-users-empty">Loading quests…</div></div>'+
 '<div class="cp-quest-editor" id="cp-quest-editor" hidden><div class="cp-quest-editor-head"><div><div class="eyebrow">QUEST CONFIGURATION</div><h2 id="cp-quest-editor-title">Add quest</h2></div><button type="button" id="cp-quest-close" aria-label="Close editor">✕</button></div>'+
 '<form id="cp-quest-form"><div class="cp-quest-form-grid">'+
 '<label>Quest ID<input id="cp-q-id" name="id" maxlength="64" placeholder="example-first-quest" required></label>'+
 '<label>Quest title<input id="cp-q-title" name="title" maxlength="80" placeholder="First steps" required></label>'+
 '<label class="wide">Description<textarea id="cp-q-description" name="description" maxlength="240" rows="2" placeholder="Describe what the member needs to do." required></textarea></label>'+
 '<label>Category<input id="cp-q-category" name="category" maxlength="24" list="cp-quest-categories" placeholder="ROCLIPS" required><datalist id="cp-quest-categories"><option value="ROCLIPS"><option value="DAILY"><option value="WEEKLY"><option value="WEBSITE"><option value="ACCOUNT"><option value="MILESTONES"></datalist></label>'+
 '<label>Event type<select id="cp-q-event" name="event_type" required><option value="app_open">Open ROCLIPS</option><option value="clip_saved">Save clip</option><option value="clip_15s">Create 15-second clip</option><option value="clip_exported">Export clip</option><option value="website_visit">Visit ROW.GG</option><option value="page_visit">Visit pages</option><option value="first_review">First product review</option><option value="review_submitted">Submit a review</option><option value="discord_connected">Connect Discord</option><option value="roblox_connected">Connect Roblox</option><option value="creator_journey">Save and export clip</option><option value="milestone_claims_5">Complete 5 quests</option><option value="milestone_claims_15">Complete 15 quests</option><option value="milestone_claims_30">Complete 30 quests</option><option value="milestone_rc_50">Earn 50 RC</option></select></label>'+
 '<label>Target count<input id="cp-q-target" name="target_count" type="number" min="1" max="1000000" step="1" value="1" required></label>'+
 '<label>RC reward<input id="cp-q-reward" name="reward_rc" type="number" min="1" max="1000000000" step="1" value="1" required></label>'+
 '<label>Reset period<select id="cp-q-period" name="period"><option value="lifetime">Lifetime (one-time)</option><option value="daily">Daily</option><option value="weekly">Weekly</option></select></label>'+
 '<label>Sort order<input id="cp-q-sort" name="sort_order" type="number" min="0" max="100000" step="1" value="100"></label>'+
 '<label class="cp-quest-active"><input id="cp-q-active" name="active" type="checkbox" checked> Quest is active and visible to members</label>'+
 '</div><div class="cp-quest-form-actions"><span id="cp-quest-form-status" role="status"></span><button type="button" id="cp-quest-cancel">Cancel</button><button type="submit" id="cp-quest-save">Save quest</button></div></form></div>'+
 '<p class="cp-users-note">Inactive quests are archived from the member-facing quest list. Existing claims and reward history are preserved; quests cannot be permanently deleted here.</p></section>';
}

function panelProductsPage(role){
 return '<section class="cp-shell" id="cp-products"><a class="cp-back" href="/command-panel">← Command Panel</a>'+
 '<div class="cp-heading"><div><h1>Product Management</h1><p>Add, edit, organize and archive products across ROW.GG catalogs.</p></div><span class="cp-role">'+role+'</span></div>'+
 '<div class="cp-quest-toolbar"><label class="cp-search-wrap"><span>⌕</span><input id="cp-product-search" type="search" maxlength="80" placeholder="Search products by name, ID or URL…" autocomplete="off"></label>'+
 '<button class="cp-refresh" id="cp-product-refresh" type="button">↻ Refresh</button><button class="cp-quest-add" id="cp-product-add" type="button">＋ Add product</button></div>'+
 '<div class="cp-quest-filters"><select id="cp-product-catalog"><option value="">All catalogs</option><option value="products">ROW.GG Products</option><option value="roblox">Roblox Products</option></select><select id="cp-product-status"><option value="">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option></select><span id="cp-product-count">Loading products…</span></div>'+
 '<div class="cp-quest-list" id="cp-product-list"><div class="cp-users-empty">Loading products…</div></div>'+
 '<div class="cp-quest-editor" id="cp-product-editor" hidden><div class="cp-quest-editor-head"><div><div class="eyebrow">PRODUCT CONFIGURATION</div><h2 id="cp-product-editor-title">Add product</h2></div><button type="button" id="cp-product-close" aria-label="Close editor">✕</button></div>'+
 '<form id="cp-product-form"><div class="cp-quest-form-grid">'+
 '<label>Catalog<select id="cp-p-catalog" name="catalog"><option value="products">ROW.GG Products</option><option value="roblox">Roblox Products</option></select></label>'+
 '<label>Product ID<input id="cp-p-slug" name="slug" maxlength="64" placeholder="product-name" required></label>'+
 '<label>Product name<input id="cp-p-name" name="name" maxlength="80" placeholder="Product name" required></label>'+
 '<label>Official HTTPS URL<input id="cp-p-url" name="official_url" maxlength="500" placeholder="https://example.com/download"></label>'+
 '<label class="wide">Description<textarea id="cp-p-description" name="description" maxlength="2000" rows="3" placeholder="Describe this product." required></textarea></label>'+
 '<label>Sort order<input id="cp-p-sort" name="sort_order" type="number" min="0" max="100000" step="1" value="100"></label>'+
 '<label class="cp-quest-active"><input id="cp-p-active" name="active" type="checkbox" checked> Product is active and visible in its catalog</label>'+
 '</div><div class="cp-quest-form-actions"><span id="cp-product-form-status" role="status"></span><button type="button" id="cp-product-cancel">Cancel</button><button type="submit" id="cp-product-save">Save product</button></div></form></div>'+
 '<p class="cp-users-note">Deactivating a product hides it from its public catalog without deleting its product record or review history. Image files can be added separately under images/products/ using the product ID.</p></section>';
}
function panelRolesPage(role){
 return '<section class="cp-shell" id="cp-roles"><a class="cp-back" href="/command-panel">← Command Panel</a>'+
 '<div class="cp-heading"><div><h1>Role Management</h1><p>Manage ROW.GG staff access using secure terminal commands.</p></div><span class="cp-role">'+role+'</span></div>'+
 '<div class="cp-role-guide"><div class="eyebrow">AVAILABLE ROLES</div><div class="cp-role-pills"><span>Owner</span><span>Administrator</span><span>Moderator</span><span>Supporter</span><span>Giveaway Manager</span><span>Member</span></div><p>Owner has full access. Administrators can manage regular staff roles but cannot assign or change Owner and Administrator accounts.</p></div>'+
 '<div class="cp-terminal"><div class="cp-terminal-bar"><span class="cp-terminal-dots"><i></i><i></i><i></i></span><span>ROW.GG — ROLE TERMINAL</span><button type="button" id="cp-role-clear">Clear</button></div>'+
 '<div class="cp-terminal-output" id="cp-role-output" role="log" aria-live="polite"><div class="cp-terminal-line cp-terminal-muted">ROW.GG Role Management Console</div><div class="cp-terminal-line">Type <b>/role help</b> to see available commands.</div></div>'+
 '<form class="cp-terminal-input" id="cp-role-form"><span>›</span><input id="cp-role-command" type="text" maxlength="400" autocomplete="off" spellcheck="false" placeholder="/role help" aria-label="Role management command" required><button type="submit" id="cp-role-run">Run</button></form></div>'+
 '<div class="cp-role-examples"><div class="eyebrow">COMMAND EXAMPLES</div><code>/role info username</code><code>/role set username Moderator</code><code>/role set email@example.com Supporter</code><code>/role remove username</code></div>'+
 '<p class="cp-users-note">All role changes are verified by Supabase on the server and recorded in the ROW.GG admin audit log. You cannot change your own role here, and the last Owner cannot be demoted.</p></section>';
}
function panelLogsPage(role){
 return '<section class="cp-shell" id="cp-logs"><a class="cp-back" href="/command-panel">← Command Panel</a>'+
 '<div class="cp-heading"><div><h1>Activity Logs</h1><p>Review protected administrative actions and management history.</p></div><span class="cp-role">'+role+'</span></div>'+
 '<div class="cp-terminal"><div class="cp-terminal-bar"><span class="cp-terminal-dots"><i></i><i></i><i></i></span><span>ROW.GG — ACTIVITY LOG CONSOLE</span><button type="button" id="cp-logs-clear">Clear</button></div>'+
 '<div class="cp-terminal-output" id="cp-logs-output" role="log" aria-live="polite"><div class="cp-terminal-line cp-terminal-muted">ROW.GG Activity Log Console</div><div class="cp-terminal-line">Type <b>/logs help</b> to see available commands.</div></div>'+
 '<form class="cp-terminal-input" id="cp-logs-form"><span>›</span><input id="cp-logs-command" type="text" maxlength="400" autocomplete="off" spellcheck="false" placeholder="/logs recent 25" aria-label="Activity log command" required><button type="submit" id="cp-logs-run">Run</button></form></div>'+
 '<div class="cp-role-examples"><div class="eyebrow">COMMAND EXAMPLES</div><code>/logs recent 25</code><code>/logs search role.set</code><code>/logs search email@example.com</code><code>/logs page 2</code></div>'+
 '<p class="cp-users-note">Logs are read-only. They include role changes and successful quest/product management actions recorded after Activity Logs was enabled. Older actions are not reconstructed.</p></section>';
}

function panelCommandsPage(role){
 return '<section class="cp-shell" id="cp-commands"><a class="cp-back" href="/command-panel">← Command Panel</a>'+
 '<div class="cp-heading"><div><h1>Commands</h1><p>Run approved ROW.GG announcements and RC rain events.</p></div><span class="cp-role">'+role+'</span></div>'+
 '<div class="cp-command-notice"><strong>Protected command runner</strong><span>Every command is checked by Supabase. Changes require confirmation and are written to the admin audit log.</span></div>'+
 '<div class="cp-terminal"><div class="cp-terminal-bar"><span class="cp-terminal-dots"><i></i><i></i><i></i></span><span>ROW.GG — COMMAND RUNNER</span><button type="button" id="cp-command-clear">Clear</button></div>'+
 '<div class="cp-terminal-output" id="cp-command-output" role="log" aria-live="polite"><div class="cp-terminal-line cp-terminal-muted">ROW.GG Command Console</div><div class="cp-terminal-line">Type <b>/commands help</b> to see available commands.</div></div>'+
 '<form class="cp-terminal-input" id="cp-command-form"><span>›</span><input id="cp-command-input" type="text" maxlength="1800" autocomplete="off" spellcheck="false" placeholder="/commands help" aria-label="ROW.GG command" required><button type="submit" id="cp-command-run">Run</button></form></div>'+
 '<div class="cp-role-examples"><div class="eyebrow">QUICK EXAMPLES</div><code>/announce list</code><code>/rain list</code><code>/commands help</code></div>'+
 '<p class="cp-users-note">Rain eligibility: members who send at least one Global Chat message during the event window. The RC pool is divided evenly; any remainder is distributed one RC at a time. Settlement is manual after the end time. No paid entry, wagering or random winner selection.</p></section>';
}

function panelUsersPage(role){
 return '<section class="cp-shell" id="cp-users"><a class="cp-back" href="/command-panel">← Command Panel</a><div class="cp-heading"><div><h1>User Management</h1><p>Search ROW.GG members and inspect their account information.</p></div><span class="cp-role">'+role+'</span></div>'+
 '<div class="cp-users-toolbar"><label class="cp-search-wrap"><span>⌕</span><input id="cp-user-search" type="search" maxlength="80" placeholder="Search email, username, Roblox, Discord or user ID…" autocomplete="off"></label><button class="cp-refresh" id="cp-user-refresh" type="button">↻ Refresh</button></div>'+
 '<div class="cp-users-meta"><span id="cp-user-count">Loading accounts…</span><span id="cp-user-status" role="status" aria-live="polite"></span></div>'+
 '<div class="cp-users-table-wrap"><table class="cp-users-table"><thead><tr><th>Member</th><th>ROW.GG username</th><th>Role</th><th>Connected accounts</th><th>Joined</th><th>Status</th></tr></thead><tbody id="cp-user-rows"><tr><td colspan="6" class="cp-users-empty">Loading users…</td></tr></tbody></table></div>'+
 '<div class="cp-pagination"><button id="cp-user-prev" type="button" disabled>← Previous</button><span id="cp-user-page">Page 1</span><button id="cp-user-next" type="button" disabled>Next →</button></div>'+
 '<section class="cp-user-details" id="cp-user-details" hidden aria-live="polite"></section>'+
 '<p class="cp-users-note">Account details are read-only in this first release. Changes to roles, bans or account access will be added only with separate server-side permissions and audit logging.</p></section>';
}
function panelPage(role,slug){
 const section=panelSections.find(x=>x[0]===slug);
 if(slug && !section)return '<section class="cp-shell"><h1>Section not found</h1><a href="/command-panel">Back to Command Panel</a></section>';
 if(slug==="users")return panelUsersPage(role);
 if(slug==="quests")return panelQuestsPage(role);
 if(slug==="products")return panelProductsPage(role);
 if(slug==="roles")return panelRolesPage(role);
 if(slug==="logs")return panelLogsPage(role);

function panelAIPage(role){
 return '<section class="cp-shell" id="cp-ai"><a class="cp-back" href="/command-panel">← Command Panel</a>'+
 '<div class="cp-heading"><div><h1>ROW AI Settings</h1><p>Choose the AI provider, model and member usage limit.</p></div><span class="cp-role">'+role+'</span></div>'+
 '<div class="cp-command-notice"><strong>Provider controls</strong><span>API keys stay in Supabase Edge Function secrets. This panel never displays or stores provider keys.</span></div>'+
 '<div class="cp-ai-settings">'+
 '<label class="cp-ai-field">AI Provider<select id="cp-ai-provider"><option value="gemini">Google Gemini</option><option value="deepseek">DeepSeek</option><option value="openai">OpenAI</option></select></label>'+
 '<label class="cp-ai-field">Model ID<input id="cp-ai-model" maxlength="100" value="gemini-2.5-flash" placeholder="Provider model ID"></label>'+
 '<label class="cp-ai-field">Daily messages per user (0 = unlimited)<input id="cp-ai-limit" type="number" min="0" max="100" step="1" value="0"></label>'+
 '<label class="cp-ai-toggle"><input id="cp-ai-enabled" type="checkbox"> Enable ROW AI for signed-in members</label>'+
 '</div>'+
 '<div class="eyebrow">API KEY STATUS</div><div class="cp-ai-key-status" id="cp-ai-key-status"><span class="row-ai-key-chip">Checking provider secrets…</span></div>'+
 '<div class="row-ai-admin-actions"><button class="primary" type="button" id="cp-ai-save">Save settings</button><button type="button" id="cp-ai-test">Test selected provider</button></div>'+
 '<div class="row-ai-admin-status" id="cp-ai-status" role="status" aria-live="polite">Loading settings…</div>'+
 '<div class="cp-ai-note"><strong>Provider API keys:</strong> Add the selected provider key as a Supabase Edge Function secret named <code>GEMINI_API_KEY</code>, <code>DEEPSEEK_API_KEY</code> or <code>OPENAI_API_KEY</code>. Never paste keys into this page or the website source. ROW AI will not switch to a paid provider automatically.</div>'+
 '<p class="cp-users-note">Only Owners and Administrators can change these settings. Every successful settings change is recorded in the existing ROW.GG admin audit log. API usage is limited per signed-in member.</p></section>';
}

 if(slug==="commands")return panelCommandsPage(role);
 if(slug==="ai")return panelAIPage(role);
 if(section)return '<section class="cp-shell"><a class="cp-back" href="/command-panel">← Command Panel</a><div class="cp-heading"><div><h1>'+section[1]+'</h1><p>'+section[2]+'</p></div><span class="cp-role">'+role+'</span></div><div class="cp-placeholder">This section is ready for its features to be designed.</div></section>';
 return '<section class="cp-shell"><div class="cp-heading"><div><div class="cp-brand">ROW.GG</div><h1>Command Panel</h1><p>ROW.GG management dashboard</p></div><span class="cp-role">'+role+'</span></div><div class="cp-grid">'+panelSections.map(([key,title,desc])=>'<a class="cp-card" href="/command-panel/'+key+'"><span class="cp-icon">'+panelIcon(key)+'</span><span class="cp-copy"><strong>'+title+'</strong><small>'+desc+'</small></span><span class="cp-arrow">›</span></a>').join('')+'</div></section>';
}
