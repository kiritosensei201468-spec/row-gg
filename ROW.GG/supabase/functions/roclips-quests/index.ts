import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });

const url = Deno.env.get("SUPABASE_URL") ?? "";
const anon = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

const admin = createClient(url, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const EVENT_TYPES = new Set(["app_open", "clip_saved", "clip_15s", "clip_exported"]);
const WEB_EVENT_TYPES = new Set(["website_visit", "page_visit", "first_review", "review_submitted"]);

async function digest(value: string) {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function randomHex(bytes: number) {
  return [...crypto.getRandomValues(new Uint8Array(bytes))]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function randomCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return [...bytes].map((b) => alphabet[b % alphabet.length]).join("");
}

async function getUser(req: Request) {
  const authorization = req.headers.get("authorization") ?? "";
  const token = authorization.replace(/^Bearer\s+/i, "");
  if (!token || !anon) return null;

  const client = createClient(url, anon, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await client.auth.getUser(token);
  return error ? null : data.user;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "POST required." }, 405);
  if (!url || !anon || !serviceKey) {
    return json({ error: "Quest service is not configured." }, 503);
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid JSON." }, 400);
  }

  const action = String(body.action ?? "");

  if (action === "list_quests" || action === "create_pairing_code" || action === "revoke_device" || action === "record_web_event") {
    const user = await getUser(req);
    if (!user) return json({ error: "Please sign in to ROW.GG." }, 401);

    if (action === "record_web_event") {
      const eventType = String(body.event_type ?? "");
      const eventId = String(body.event_id ?? "");
      const page = String(body.page ?? "").toLowerCase().replace(/[^a-z0-9/_-]/g, "").slice(0, 120);
      if (!WEB_EVENT_TYPES.has(eventType) || !UUID_RE.test(eventId)) {
        return json({ error: "Invalid website quest event." }, 400);
      }
      if (eventType === "page_visit" && !page.startsWith("/")) {
        return json({ error: "Invalid page visit." }, 400);
      }
      if (eventType === "first_review" || eventType === "review_submitted") {
        let reviewQuery = admin.from("app_reviews").select("id").eq("user_id", user.id).limit(1);
        if (eventType === "review_submitted") {
          reviewQuery = reviewQuery.gte("created_at", new Date(Date.UTC(
            new Date().getUTCFullYear(), new Date().getUTCMonth(), new Date().getUTCDate()
          )).toISOString());
        }
        const { data: reviewRows, error: reviewError } = await reviewQuery;
        if (reviewError || !reviewRows?.length) {
          return json({ error: "Submit a product review before claiming this quest progress." }, 400);
        }
      }
      const { data, error } = await admin.rpc("record_roclips_quest_event", {
        p_user_id: user.id,
        p_device_id: null,
        p_event_id: eventId,
        p_event_type: eventType,
        p_metadata: eventType === "page_visit" ? { page } : {},
      });
      if (error) return json({ error: "Could not record this quest activity." }, 500);
      return json({ ok: true, ...data });
    }

    if (action === "create_pairing_code") {
      const now = new Date().toISOString();
      await admin
        .from("rowgg_roclips_pairing_codes")
        .delete()
        .eq("user_id", user.id)
        .lt("expires_at", now);

      const code = randomCode();
      const codeHash = await digest(code);
      const { error } = await admin.from("rowgg_roclips_pairing_codes").insert({
        user_id: user.id,
        code_hash: codeHash,
        expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
      });

      if (error) return json({ error: "Could not create a connection code." }, 500);
      return json({ code, expires_in_seconds: 600 });
    }

    if (action === "revoke_device") {
      const deviceId = String(body.device_id ?? "");
      if (!UUID_RE.test(deviceId)) return json({ error: "Invalid device." }, 400);

      const { data, error } = await admin
        .from("rowgg_roclips_devices")
        .update({ revoked_at: new Date().toISOString() })
        .eq("id", deviceId)
        .eq("user_id", user.id)
        .is("revoked_at", null)
        .select("id")
        .maybeSingle();

      if (error) return json({ error: "Could not disconnect this device." }, 500);
      if (!data) return json({ error: "Device not found or already disconnected." }, 404);
      return json({ ok: true, message: "ROCLIPS device disconnected." });
    }

    const [
      { data: quests, error: questError },
      { data: events, error: eventError },
      { data: claims, error: claimError },
      { data: devices, error: deviceError },
      { data: profile, error: profileError },
      { data: walletTransactions, error: walletError },
    ] = await Promise.all([
      admin.from("rowgg_quests")
        .select("id,title,description,category,event_type,target_count,reward_rc,period,sort_order")
        .eq("active", true)
        .order("sort_order"),
      admin.from("rowgg_quest_events")
        .select("event_type,created_at,metadata")
        .eq("user_id", user.id),
      admin.from("rowgg_quest_claims")
        .select("quest_id,period_start,reward_rc,created_at")
        .eq("user_id", user.id)
        .eq("status", "approved"),
      admin.from("rowgg_roclips_devices")
        .select("id,device_name,last_seen_at,created_at")
        .eq("user_id", user.id)
        .is("revoked_at", null),
      admin.from("profiles")
        .select("username,roblox_user_id,discord_user_id")
        .eq("id", user.id)
        .maybeSingle(),
      admin.from("rowgg_wallet_transactions")
        .select("amount_rc")
        .eq("user_id", user.id),
    ]);

    if (questError || eventError || claimError || deviceError || profileError || walletError) {
      return json({ error: "Could not load quest progress." }, 500);
    }

    const syncAccountEvent = async (eventType: string) => {
      if ((events ?? []).some((event) => event.event_type === eventType)) return;
      const { error } = await admin.rpc("record_roclips_quest_event", {
        p_user_id: user.id,
        p_device_id: null,
        p_event_id: crypto.randomUUID(),
        p_event_type: eventType,
        p_metadata: {},
      });
      if (error) throw error;
    };
    if (profile?.discord_user_id) await syncAccountEvent("discord_connected");
    if (profile?.roblox_user_id) await syncAccountEvent("roblox_connected");

    const now = new Date();
    const dayStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    const monday = new Date(dayStart);
    monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
    const currentWeekEvents = (events ?? []).filter((event) => new Date(event.created_at) >= monday);
    const hasSave = currentWeekEvents.some((event) => event.event_type === "clip_saved");
    const hasExport = currentWeekEvents.some((event) => event.event_type === "clip_exported");
    if (hasSave && hasExport && !currentWeekEvents.some((event) => event.event_type === "creator_journey")) {
      await admin.rpc("record_roclips_quest_event", {
        p_user_id: user.id,
        p_device_id: null,
        p_event_id: crypto.randomUUID(),
        p_event_type: "creator_journey",
        p_metadata: {},
      });
    }

    const [freshEventsResult, freshClaimsResult, freshWalletResult] = await Promise.all([
      admin.from("rowgg_quest_events").select("event_type,created_at,metadata").eq("user_id", user.id),
      admin.from("rowgg_quest_claims").select("quest_id,period_start,reward_rc,created_at").eq("user_id", user.id).eq("status", "approved"),
      admin.from("rowgg_wallet_transactions").select("amount_rc").eq("user_id", user.id),
    ]);
    if (freshEventsResult.error || freshClaimsResult.error || freshWalletResult.error) {
      return json({ error: "Could not refresh quest progress." }, 500);
    }
    const allEvents = freshEventsResult.data ?? [];
    const allClaims = freshClaimsResult.data ?? [];
    const totalEarned = (freshWalletResult.data ?? []).reduce((sum, item) => sum + Number(item.amount_rc || 0), 0);

    const rows = (quests ?? []).map((quest) => {
      const periodStart = quest.period === "daily"
        ? dayStart
        : quest.period === "weekly"
        ? monday
        : new Date("2000-01-01T00:00:00.000Z");
      const matching = allEvents.filter((event) =>
        event.event_type === quest.event_type &&
        new Date(event.created_at) >= periodStart
      );

      let progress = matching.length;
      if (quest.event_type === "app_open" || quest.event_type === "website_visit") {
        progress = new Set(matching.map((event) => new Date(event.created_at).toISOString().slice(0, 10))).size;
      } else if (quest.event_type === "page_visit") {
        progress = new Set(matching.map((event) => String(event.metadata?.page || "")).filter(Boolean)).size;
      } else if (quest.event_type === "milestone_rc_50") {
        progress = totalEarned;
      } else if (quest.event_type.startsWith("milestone_claims_")) {
        progress = allClaims.filter((claim) => !String(claim.quest_id).startsWith("milestone-")).length;
      }

      const periodKey = periodStart.toISOString().slice(0, 10);
      const claimed = allClaims.some((claim) =>
        claim.quest_id === quest.id && claim.period_start === periodKey
      );

      return {
        ...quest,
        progress: Math.min(progress, quest.target_count),
        claimed,
        completed: claimed || progress >= quest.target_count,
      };
    });

    return json({ quests: rows, devices: devices ?? [] });
  }

  if (action === "redeem_pairing_code") {
    const code = String(body.code ?? "").replace(/[^A-Za-z0-9]/g, "").toUpperCase();
    const installationId = String(body.installation_id ?? "");
    const appVersion = String(body.app_version ?? "").slice(0, 40);
    const deviceName = String(body.device_name ?? "ROCLIPS PC").slice(0, 80);

    if (!/^[A-HJ-NP-Z2-9]{8}$/.test(code) || !UUID_RE.test(installationId)) {
      return json({ error: "Enter the 8-character code shown on ROW.GG." }, 400);
    }

    const codeHash = await digest(code);
    const { data: pairing, error: pairingError } = await admin
      .from("rowgg_roclips_pairing_codes")
      .select("id,user_id")
      .eq("code_hash", codeHash)
      .is("used_at", null)
      .gt("expires_at", new Date().toISOString())
      .maybeSingle();

    if (pairingError || !pairing) {
      return json({ error: "That code is invalid, expired or already used. Generate a new one on ROW.GG." }, 400);
    }

    const secret = randomHex(32);
    const secretHash = await digest(secret);

    const { data: consumed, error: consumeError } = await admin
      .from("rowgg_roclips_pairing_codes")
      .update({ used_at: new Date().toISOString() })
      .eq("id", pairing.id)
      .is("used_at", null)
      .select("id")
      .maybeSingle();

    if (consumeError || !consumed) {
      return json({ error: "That code has already been used. Generate a new one." }, 409);
    }

    const { error: deviceError } = await admin
      .from("rowgg_roclips_devices")
      .upsert({
        user_id: pairing.user_id,
        installation_id: installationId,
        device_secret_hash: secretHash,
        device_name: deviceName,
        app_version: appVersion,
        last_seen_at: new Date().toISOString(),
        revoked_at: null,
      }, { onConflict: "user_id,installation_id" });

    if (deviceError) return json({ error: "Could not register this PC. Generate a new connection code and try again." }, 500);

    return json({
      device_secret: secret,
      message: "ROCLIPS is connected to your ROW.GG account.",
    });
  }

  if (action === "record_event") {
    const secret = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
    const eventType = String(body.event_type ?? "");
    const eventId = String(body.event_id ?? "");

    if (!secret || secret.length < 40 || !UUID_RE.test(eventId) || !EVENT_TYPES.has(eventType)) {
      return json({ error: "Invalid device event." }, 400);
    }

    const secretHash = await digest(secret);
    const { data: device, error: deviceError } = await admin
      .from("rowgg_roclips_devices")
      .select("id,user_id")
      .eq("device_secret_hash", secretHash)
      .is("revoked_at", null)
      .maybeSingle();

    if (deviceError || !device) {
      return json({ error: "This ROCLIPS installation is not linked. Reconnect it from ROW.GG." }, 401);
    }

    const { data, error: eventError } = await admin.rpc("record_roclips_quest_event", {
      p_user_id: device.user_id,
      p_device_id: device.id,
      p_event_id: eventId,
      p_event_type: eventType,
    });

    if (eventError) return json({ error: "Could not sync this quest event." }, 500);
    return json({ ok: true, ...data });
  }

  return json({ error: "Unknown action." }, 400);
});
