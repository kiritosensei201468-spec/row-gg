import { createClient } from "npm:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const PUBLISHABLE_KEY = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
const secretKeys = (() => {
  try { return JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}"); }
  catch { return {}; }
})();
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? secretKeys.default ?? "";
const CLIENT_ID = Deno.env.get("DISCORD_CLIENT_ID") ?? "";
const CLIENT_SECRET = Deno.env.get("DISCORD_CLIENT_SECRET") ?? "";
const SITE_URL = (Deno.env.get("ROWGG_SITE_URL") ?? "https://row-gg.vercel.app").replace(/\/$/, "");
const REDIRECT_URI = Deno.env.get("DISCORD_REDIRECT_URI") ??
  "https://enrpidtrrbhmsqszpwbs.supabase.co/functions/v1/discord-oauth?action=callback";

const admin = createClient(SUPABASE_URL, SERVICE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const cors = {
  "Access-Control-Allow-Origin": SITE_URL,
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const redirect = (result: string, reason?: string) => {
  const target = new URL("/account/settings", SITE_URL);
  target.searchParams.set("discord", result);
  if (reason) target.searchParams.set("reason", reason);
  return Response.redirect(target.toString(), 302);
};
function randomString(bytes = 32) {
  const data = new Uint8Array(bytes);
  crypto.getRandomValues(data);
  return Array.from(data, b => b.toString(16).padStart(2, "0")).join("");
}
async function getSignedInUser(req: Request) {
  const authorization = req.headers.get("Authorization") ?? "";
  const jwt = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
  if (!jwt || !SUPABASE_URL || !PUBLISHABLE_KEY) return null;
  const userClient = createClient(SUPABASE_URL, PUBLISHABLE_KEY, {
    global: { headers: { Authorization: `Bearer ${jwt}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await userClient.auth.getUser(jwt);
  return error ? null : data.user;
}
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const url = new URL(req.url);

  if (url.searchParams.get("action") === "callback" && req.method === "GET") {
    const code = url.searchParams.get("code");
    const state = url.searchParams.get("state");
    if (!state || !SERVICE_KEY || !CLIENT_ID || !CLIENT_SECRET) return redirect("error", "configuration");
    try {
      const { data: saved, error: stateError } = await admin
        .from("discord_oauth_states")
        .select("id,user_id,expires_at")
        .eq("state", state).maybeSingle();
      if (stateError || !saved || new Date(saved.expires_at).getTime() < Date.now()) {
        if (saved?.id) await admin.from("discord_oauth_states").delete().eq("id", saved.id);
        return redirect("error", "invalid_state");
      }
      await admin.from("discord_oauth_states").delete().eq("id", saved.id);

      if (url.searchParams.get("error")) return redirect("cancelled");
      if (!code) return redirect("error", "missing_code");

      const credentials = btoa(`${CLIENT_ID}:${CLIENT_SECRET}`);
      const tokenResponse = await fetch("https://discord.com/api/oauth2/token", {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          "Authorization": `Basic ${credentials}`,
        },
        body: new URLSearchParams({
          grant_type: "authorization_code",
          code,
          redirect_uri: REDIRECT_URI,
        }),
      });
      if (!tokenResponse.ok) return redirect("error", "token_exchange");
      const token = await tokenResponse.json();
      if (!token.access_token) return redirect("error", "missing_token");

      const userResponse = await fetch("https://discord.com/api/v10/users/@me", {
        headers: { Authorization: `Bearer ${token.access_token}` },
      });
      if (!userResponse.ok) return redirect("error", "profile_fetch");
      const discord = await userResponse.json();
      if (!discord.id || !discord.username) return redirect("error", "profile_incomplete");

      let avatarUrl: string | null = null;
      if (typeof discord.avatar === "string" && discord.avatar.length) {
        const extension = discord.avatar.startsWith("a_") ? "gif" : "png";
        avatarUrl = `https://cdn.discordapp.com/avatars/${encodeURIComponent(String(discord.id))}/${encodeURIComponent(discord.avatar)}.${extension}?size=128`;
      }

      const { error: saveError } = await admin.from("profiles").update({
        discord_user_id: String(discord.id),
        discord_username: String(discord.username),
        discord_avatar_url: avatarUrl,
      }).eq("id", saved.user_id);
      if (saveError) {
        if (saveError.code === "23505") return redirect("error", "already_linked");
        return redirect("error", "save_failed");
      }
      return redirect("success");
    } catch {
      return redirect("error", "callback_failed");
    }
  }

  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  const user = await getSignedInUser(req);
  if (!user) return json({ error: "Please sign in to ROW.GG first." }, 401);
  if (!SERVICE_KEY) return json({ error: "Discord linking is not configured on the server yet." }, 503);

  try {
    const body = await req.json();
    if (body.action === "disconnect") {
      const { error } = await admin.from("profiles").update({
        discord_user_id: null,
        discord_username: null,
        discord_avatar_url: null,
      }).eq("id", user.id);
      if (error) return json({ error: "Could not disconnect your Discord account." }, 500);
      return json({ success: true });
    }
    if (body.action !== "start") return json({ error: "Unknown action." }, 400);
    if (!CLIENT_ID || !CLIENT_SECRET) return json({ error: "Discord linking is not configured on the server yet." }, 503);

    const state = randomString(32);
    const { error: insertError } = await admin.from("discord_oauth_states").insert({
      state,
      user_id: user.id,
      expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
    });
    if (insertError) return json({ error: "Could not start Discord authorization. Please try again." }, 500);

    const authorize = new URL("https://discord.com/oauth2/authorize");
    authorize.search = new URLSearchParams({
      client_id: CLIENT_ID,
      redirect_uri: REDIRECT_URI,
      response_type: "code",
      scope: "identify",
      state,
      prompt: "consent",
    }).toString();
    return json({ authorization_url: authorize.toString() });
  } catch {
    return json({ error: "Could not start Discord authorization." }, 400);
  }
});
