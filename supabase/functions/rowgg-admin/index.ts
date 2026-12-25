import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, x-client-info, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

const PAGE_SIZE = 50;
const SEARCH_PAGE_SIZE = 1000;
const SEARCH_MAX_PAGES = 20;

function reply(status: number, payload: Record<string, unknown>) {
  return new Response(JSON.stringify(payload), { status, headers: corsHeaders });
}

function normalize(value: unknown) {
  return String(value ?? "").trim().toLowerCase();
}

function mapUser(user: any, profile: any) {
  return {
    id: user.id,
    email: user.email ?? null,
    username: profile?.username ?? user.user_metadata?.username ?? user.user_metadata?.display_name ?? null,
    created_at: user.created_at ?? null,
    last_sign_in_at: user.last_sign_in_at ?? null,
    email_confirmed_at: user.email_confirmed_at ?? null,
    banned_until: user.banned_until ?? null,
    role: user.app_metadata?.rowgg_role ?? "Member",
    roblox_user_id: profile?.roblox_user_id ?? null,
    roblox_username: profile?.roblox_username ?? null,
    roblox_avatar_url: profile?.roblox_avatar_url ?? null,
    discord_user_id: profile?.discord_user_id ?? null,
    discord_username: profile?.discord_username ?? null,
    discord_avatar_url: profile?.discord_avatar_url ?? null,
  };
}

async function attachProfiles(admin: any, users: any[]) {
  const ids = users.map((user) => user.id).filter(Boolean);
  if (!ids.length) return new Map<string, any>();

  const profileMap = new Map<string, any>();
  for (let start = 0; start < ids.length; start += 500) {
    const batch = ids.slice(start, start + 500);
    const { data, error } = await admin
      .from("profiles")
      .select("id,username,roblox_user_id,roblox_username,roblox_avatar_url,discord_user_id,discord_username,discord_avatar_url")
      .in("id", batch);

    if (error) throw new Error("Could not load account profiles.");
    for (const profile of data ?? []) profileMap.set(profile.id, profile);
  }
  return profileMap;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return reply(405, { error: "Method not allowed." });

  const authorization = req.headers.get("Authorization") ?? "";
  const tokenMatch = authorization.match(/^Bearer\\s+(.+)$/i);
  if (!tokenMatch) return reply(401, { error: "Please sign in again." });

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceRoleKey) return reply(500, { error: "Admin service is not configured." });

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: authData, error: authError } = await admin.auth.getUser(tokenMatch[1]);
  if (authError || !authData.user) return reply(401, { error: "Your session is invalid. Please sign in again." });

  const callerRole = normalize(authData.user.app_metadata?.rowgg_role);
  if (callerRole !== "owner" && callerRole !== "administrator") {
    return reply(403, { error: "You do not have permission to view User Management." });
  }

  let body: any;
  try { body = await req.json(); } catch { return reply(400, { error: "Invalid request body." }); }
  if (body?.action !== "list_users") return reply(400, { error: "Unknown admin action." });

  const page = Math.max(1, Math.min(500, Math.floor(Number(body.page) || 1)));
  const query = String(body.query ?? "").trim().slice(0, 80).toLowerCase();

  try {
    if (query) {
      const matching: any[] = [];
      let scanned = 0;
      let searchTruncated = false;
      for (let scanPage = 1; scanPage <= SEARCH_MAX_PAGES; scanPage++) {
        const { data, error } = await admin.auth.admin.listUsers({ page: scanPage, perPage: SEARCH_PAGE_SIZE });
        if (error) return reply(502, { error: "Could not search ROW.GG accounts." });
        const authUsers = data.users ?? [];
        if (!authUsers.length) break;
        scanned += authUsers.length;
        const profiles = await attachProfiles(admin, authUsers);
        for (const user of authUsers) {
          const mapped = mapUser(user, profiles.get(user.id));
          const searchable = [
            mapped.id, mapped.email, mapped.username, mapped.role,
            mapped.roblox_username, mapped.roblox_user_id,
            mapped.discord_username, mapped.discord_user_id,
          ].map(normalize).join(" ");
          if (searchable.includes(query)) matching.push(mapped);
        }
        if (authUsers.length < SEARCH_PAGE_SIZE) break;
        if (scanPage === SEARCH_MAX_PAGES) searchTruncated = true;
      }
      const start = (page - 1) * PAGE_SIZE;
      return reply(200, {
        users: matching.slice(start, start + PAGE_SIZE),
        page, per_page: PAGE_SIZE, total: matching.length,
        has_more: start + PAGE_SIZE < matching.length || searchTruncated,
        search_truncated: searchTruncated, scanned,
      });
    }

    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: PAGE_SIZE });
    if (error) return reply(502, { error: "Could not load ROW.GG accounts." });
    const authUsers = data.users ?? [];
    const profiles = await attachProfiles(admin, authUsers);
    return reply(200, {
      users: authUsers.map((user: any) => mapUser(user, profiles.get(user.id))),
      page, per_page: PAGE_SIZE, total: null,
      has_more: authUsers.length === PAGE_SIZE, search_truncated: false,
    });
  } catch (error) {
    console.error("rowgg-admin list_users failed:", error);
    return reply(500, { error: "User Management could not load accounts right now." });
  }
});
