// ROW.GG Command Panel UI and section renderers.
const panelSections = [
  ["users","User Management","Search members, inspect account details and linked accounts."],
  ["quests","Quest Management","Add, edit and manage quests and RC rewards."],
  ["products","Product Management","Add, edit and manage products."],
  ["roles","Role Management","Manage staff roles and permissions."],
  ["logs","Activity Logs","View staff actions and management history."],
  ["commands","Commands","Rain, Giveaway and Announce."]
];
const panelIcons = {
 users:'<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M16 5a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 5v1"/>',
 quests:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h4"/>',
 products:'<path d="m12 3 9 5v9l-9 5-9-5V8zM3 8l9 5 9-5M12 13v9"/>',
 roles:'<path d="m12 3 8 3v6c0 5-4 8-8 10-4-2-8-5-8-10V6z"/>',
 logs:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
 commands:'<path d="m4 7 6 5-6 5m9 1h7"/>'
};
function panelRole(user){
 const role=String(user?.app_metadata?.rowgg_role||"").toLowerCase();
 return role==="owner"?"Owner":role==="administrator"?"Administrator":"";
}
function panelIcon(key){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+panelIcons[key]+'</svg>'}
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
 if(section)return '<section class="cp-shell"><a class="cp-back" href="/command-panel">← Command Panel</a><div class="cp-heading"><div><h1>'+section[1]+'</h1><p>'+section[2]+'</p></div><span class="cp-role">'+role+'</span></div><div class="cp-placeholder">This section is ready for its features to be designed.</div></section>';
 return '<section class="cp-shell"><div class="cp-heading"><div><div class="cp-brand">ROW.GG</div><h1>Command Panel</h1><p>ROW.GG management dashboard</p></div><span class="cp-role">'+role+'</span></div><div class="cp-grid">'+panelSections.map(([key,title,desc])=>'<a class="cp-card" href="/command-panel/'+key+'"><span class="cp-icon">'+panelIcon(key)+'</span><span class="cp-copy"><strong>'+title+'</strong><small>'+desc+'</small></span><span class="cp-arrow">›</span></a>').join('')+'</div></section>';
}
