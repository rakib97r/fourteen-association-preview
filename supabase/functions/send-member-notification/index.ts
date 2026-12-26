import { createClient } from "npm:@supabase/supabase-js@2";
import * as webpush from "jsr:@negrel/webpush@0.5.0";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply({ error: "Method not allowed" }, 405);
  try {
    const authHeader = req.headers.get("Authorization") || "";
    if (!authHeader.startsWith("Bearer ")) return reply({ error: "লগইন প্রয়োজন" }, 401);
    const url = Deno.env.get("SUPABASE_URL")!;
    const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
    const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const userClient = createClient(url, anon, { global: { headers: { Authorization: authHeader } } });
    const { data: { user }, error: authError } = await userClient.auth.getUser();
    if (authError || !user) return reply({ error: "অনুমতি যাচাই করা যায়নি" }, 401);

    const admin = createClient(url, service);
    const { data: profile, error: profileError } = await admin.from("user_profiles").select("role").eq("id", user.id).single();
    if (profileError || String(profile?.role || "").toLowerCase() !== "treasurer")
      return reply({ error: "শুধু Treasurer নোটিশ পাঠাতে পারবেন" }, 403);

    const body = await req.json();
    const noticeId = String(body?.notification_id || "");
    if (!noticeId) return reply({ error: "নোটিশের আইডি পাওয়া যায়নি" }, 400);
    const { data: notice, error: noticeError } = await admin.from("association_records")
      .select("id,title,record_date,details,data,status")
      .eq("id", noticeId).eq("module_key", "member_notifications").is("member_id", null).single();
    if (noticeError || !notice || notice.status !== "active")
      return reply({ error: "প্রকাশিত নোটিশ পাওয়া যায়নি" }, 404);

    const rawKeys = Deno.env.get("VAPID_KEYS");
    if (!rawKeys) return reply({ error: "সার্ভারে VAPID_KEYS secret সেট করা হয়নি" }, 500);
    const vapidKeys = await webpush.importVapidKeys(JSON.parse(rawKeys));
    const appServer = await webpush.ApplicationServer.new({
      contactInformation: "mailto:admin@example.com",
      vapidKeys,
    });
    const { data: subscriptions, error: subError } = await admin.from("association_push_subscriptions")
      .select("id,subscription");
    if (subError) throw subError;

    const details = String(notice.data?.details || notice.details || "").trim();
    const message = JSON.stringify({
      title: String(notice.title || "FOURTEEN ASSOCIATION"),
      body: details.slice(0, 180) || "অ্যাসোসিয়েশনের নতুন একটি নোটিশ প্রকাশিত হয়েছে।",
      url: new URL("./", req.headers.get("origin") || "https://rakib97r.github.io/fourteen-association-preview/").toString(),
      noticeId: notice.id,
    });
    let sent = 0, failed = 0, removed = 0;
    for (const row of subscriptions || []) {
      try {
        await appServer.subscribe(row.subscription).pushTextMessage(message, { ttl: 3600 });
        sent++;
      } catch (err) {
        failed++;
        if (err instanceof webpush.PushMessageError && err.isGone()) {
          await admin.from("association_push_subscriptions").delete().eq("id", row.id);
          removed++;
        }
      }
    }
    return reply({ ok: true, sent, failed, removed, total: (subscriptions || []).length });
  } catch (error) {
    console.error("send-member-notification:", error);
    return reply({ error: error instanceof Error ? error.message : "নোটিফিকেশন পাঠানো যায়নি" }, 500);
  }
});
