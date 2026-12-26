import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "https://rakib97r.github.io",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function makeTemporaryPassword() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%";
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  return Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join("");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    return json({ error: "Supabase function environment is incomplete." }, 500);
  }

  const authorization = req.headers.get("Authorization") || "";
  if (!authorization.startsWith("Bearer ")) {
    return json({ error: "লগইন সেশন পাওয়া যায়নি।" }, 401);
  }

  const callerClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: authData, error: authError } = await callerClient.auth.getUser();
  if (authError || !authData.user) return json({ error: "লগইন সেশন যাচাই করা যায়নি।" }, 401);
  const caller = authData.user;

  let body: { action?: string; member_id?: string; password?: string };
  try {
    body = await req.json();
  } catch {
    return json({ error: "অনুরোধের তথ্য সঠিক নয়।" }, 400);
  }

  if (body.action === "update_own_password") {
    const password = String(body.password || "");
    if (password.length < 10) return json({ error: "পাসওয়ার্ড কমপক্ষে ১০ অক্ষরের হতে হবে।" }, 400);

    const metadata = { ...(caller.app_metadata || {}), must_change_password: false };
    const { error } = await admin.auth.admin.updateUserById(caller.id, {
      password,
      app_metadata: metadata,
    });
    if (error) return json({ error: error.message }, 400);
    return json({ success: true });
  }

  if (body.action !== "create_or_reset_member_password") {
    return json({ error: "অনুরোধের ধরন সঠিক নয়।" }, 400);
  }

  // Only an authenticated Treasurer may issue a member password.
  const { data: callerProfile, error: profileError } = await admin
    .from("user_profiles")
    .select("role")
    .eq("id", caller.id)
    .maybeSingle();
  if (profileError || callerProfile?.role !== "treasurer") {
    return json({ error: "শুধু কোষাধ্যক্ষ সদস্যের লগইন অ্যাকাউন্ট তৈরি বা রিসেট করতে পারবেন।" }, 403);
  }

  const memberId = String(body.member_id || "");
  if (!memberId) return json({ error: "সদস্য নির্বাচন করা হয়নি।" }, 400);

  const { data: member, error: memberError } = await admin
    .from("members")
    .select("id,full_name,status,legacy_active,legacy_payload")
    .eq("id", memberId)
    .maybeSingle();
  if (memberError || !member) return json({ error: "সদস্যের তথ্য পাওয়া যায়নি।" }, 404);
  if ((member.status && member.status !== "active") || member.legacy_active === false) {
    return json({ error: "নিষ্ক্রিয় সদস্যের লগইন অ্যাকাউন্ট তৈরি করা যাবে না।" }, 400);
  }

  const payload = member.legacy_payload && typeof member.legacy_payload === "object"
    ? member.legacy_payload
    : {};
  const profile = payload.profile && typeof payload.profile === "object" ? payload.profile : payload;
  const email = String(profile.email || "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json({ error: "সদস্যের প্রোফাইলে সঠিক নিবন্ধিত ইমেইল নেই।" }, 400);
  }

  // Do not issue credentials if the same email is attached to another member.
  const { data: emailMatches, error: emailMatchError } = await admin
    .from("members")
    .select("id")
    .ilike("legacy_payload->profile->>email", email)
    .limit(2);
  if (emailMatchError) return json({ error: "ইমেইল-সংযুক্ত সদস্য যাচাই করা যায়নি: " + emailMatchError.message }, 500);
  if (!emailMatches || emailMatches.length !== 1 || emailMatches[0].id !== member.id) {
    return json({ error: "এই ইমেইলটি একাধিক সদস্যের সঙ্গে যুক্ত বা সদস্যের প্রোফাইলের সঙ্গে মেলেনি। আগে সদস্যের ইমেইল তথ্য ঠিক করো।" }, 409);
  }

  const temporaryPassword = makeTemporaryPassword();
  let existingUser: any = null;
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) return json({ error: "Auth ব্যবহারকারীর তালিকা যাচাই করা যায়নি: " + error.message }, 500);
    existingUser = data.users.find((user) => String(user.email || "").toLowerCase() === email) || null;
    if (existingUser || data.users.length < 1000) break;
  }

  let userId: string;
  if (existingUser) {
    const { data: existingProfile, error: existingProfileError } = await admin
      .from("user_profiles")
      .select("role")
      .eq("id", existingUser.id)
      .maybeSingle();
    if (existingProfileError) return json({ error: "বিদ্যমান অ্যাকাউন্টের ভূমিকা যাচাই করা যায়নি।" }, 500);
    if (existingProfile?.role === "treasurer") {
      return json({ error: "এই ইমেইলটি কোষাধ্যক্ষ অ্যাকাউন্টে ব্যবহৃত। সদস্যের জন্য অন্য নিবন্ধিত ইমেইল ব্যবহার করো।" }, 409);
    }

    const appMetadata = { ...(existingUser.app_metadata || {}), must_change_password: true };
    const { data, error } = await admin.auth.admin.updateUserById(existingUser.id, {
      password: temporaryPassword,
      email_confirm: true,
      app_metadata: appMetadata,
    });
    if (error || !data.user) return json({ error: error?.message || "অ্যাকাউন্ট রিসেট করা যায়নি।" }, 400);
    userId = data.user.id;
  } else {
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password: temporaryPassword,
      email_confirm: true,
      app_metadata: { must_change_password: true },
      user_metadata: { full_name: member.full_name || "" },
    });
    if (error || !data.user) return json({ error: error?.message || "নতুন অ্যাকাউন্ট তৈরি করা যায়নি।" }, 400);
    userId = data.user.id;
  }

  return json({
    success: true,
    member_id: memberId,
    email,
    user_id: userId,
    temporary_password: temporaryPassword,
    must_change_password: true,
  });
});
