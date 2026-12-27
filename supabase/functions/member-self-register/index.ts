import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
};
function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
}
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const url = Deno.env.get("SUPABASE_URL"), anon = Deno.env.get("SUPABASE_ANON_KEY"), service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !anon || !service) return json({ error: "Supabase function environment is incomplete." }, 500);
  let body: { name?: string; email?: string; password?: string };
  try { body = await req.json(); } catch { return json({ error: "অনুরোধের তথ্য সঠিক নয়।" }, 400); }
  const name = String(body.name || "").trim(), email = String(body.email || "").trim().toLowerCase(), password = String(body.password || "");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "সঠিক ইমেইল ঠিকানা লিখো।" }, 400);
  if (password.length < 8) return json({ error: "পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।" }, 400);
  const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: matches, error: matchError } = await admin.from("members")
    .select("id,full_name,status,legacy_active,legacy_payload")
    .ilike("legacy_payload->profile->>email", email).limit(2);
  if (matchError) return json({ error: "সদস্য তালিকা যাচাই করা যায়নি।" }, 500);
  if (!matches || matches.length !== 1) return json({ error: "এই ইমেইলটি ঠিক একজন সদস্যের প্রোফাইলে নিবন্ধিত থাকতে হবে। কোষাধ্যক্ষের সঙ্গে যোগাযোগ করো।" }, 404);
  const member = matches[0];
  if ((member.status && String(member.status).toLowerCase() !== "active") || member.legacy_active === false)
    return json({ error: "নিষ্ক্রিয় সদস্যের অ্যাকাউন্ট তৈরি করা যাবে না।" }, 403);
  const payload = member.legacy_payload && typeof member.legacy_payload === "object" ? member.legacy_payload : {};
  const profile = payload.profile && typeof payload.profile === "object" ? payload.profile : payload;
  if (String(profile.email || "").trim().toLowerCase() !== email)
    return json({ error: "নিবন্ধিত ইমেইল মেলেনি।" }, 409);
  const { data: existingProfiles, error: profileError } = await admin.from("members")
    .select("id").ilike("legacy_payload->profile->>email", email).neq("id", member.id).limit(1);
  if (profileError) return json({ error: "ইমেইল যাচাই করা যায়নি।" }, 500);
  if (existingProfiles?.length) return json({ error: "এই ইমেইল একাধিক সদস্যের সঙ্গে যুক্ত। কোষাধ্যক্ষের সঙ্গে যোগাযোগ করো।" }, 409);
  let existingUser: any = null;
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) return json({ error: "আগের অ্যাকাউন্ট যাচাই করা যায়নি।" }, 500);
    existingUser = data.users.find((u) => String(u.email || "").toLowerCase() === email) || null;
    if (existingUser || data.users.length < 1000) break;
  }
  if (existingUser) {
    if (existingUser.email_confirmed_at) return json({ error: "এই ইমেইলে আগে থেকেই সক্রিয় অ্যাকাউন্ট আছে। সরাসরি লগইন করো।" }, 409);
    const { data: profileRow, error: roleError } = await admin.from("user_profiles")
      .select("role").eq("id", existingUser.id).maybeSingle();
    if (roleError || !profileRow || String(profileRow.role || "").toLowerCase() !== "member")
      return json({ error: "এই ইমেইলের পুরোনো অ্যাকাউন্টটি সদস্য অ্যাকাউন্ট হিসেবে যাচাই করা যায়নি। কোষাধ্যক্ষের সঙ্গে যোগাযোগ করো।" }, 409);
    const { data: updated, error: updateError } = await admin.auth.admin.updateUserById(existingUser.id, {
      password, email_confirm: true,
      user_metadata: { ...(existingUser.user_metadata || {}), full_name: member.full_name || name || "" },
      app_metadata: { ...(existingUser.app_metadata || {}), account_type: "association_member" },
    });
    if (updateError || !updated.user) return json({ error: updateError?.message || "পুরোনো অ্যাকাউন্ট সক্রিয় করা যায়নি।" }, 400);
    return json({ success: true, user_id: updated.user.id, existing_account_activated: true });
  }
  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email, password, email_confirm: true, user_metadata: { full_name: member.full_name || name || "" },
    app_metadata: { account_type: "association_member" },
  });
  if (createError || !created.user) {
    const message = createError?.message || "অ্যাকাউন্ট তৈরি করা যায়নি।";
    return json({ error: /already|registered|exists/i.test(message) ? "এই ইমেইলে আগে থেকেই অ্যাকাউন্ট আছে। সরাসরি লগইন করো।" : message }, 409);
  }
  return json({ success: true, user_id: created.user.id });
});
