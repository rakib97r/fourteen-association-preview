/* global supabase */
(function () {
  "use strict";

  const config = window.FOURTEEN_SUPABASE_CONFIG || {};
  const validKey = config.publishableKey &&
    config.publishableKey !== "PASTE_YOUR_SUPABASE_PUBLISHABLE_KEY_HERE";

  if (!window.supabase || !config.url || !validKey) {
    window.FourteenBackend = {
      ready: false,
      error: "Supabase SDK বা Project URL/Publishable Key কনফিগার করা হয়নি।"
    };
    return;
  }

  const client = window.supabase.createClient(config.url, config.publishableKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true
    }
  });

  window.FourteenBackend = {
    ready: true,
    client,
    async signUp(email, password, fullName) {
      const { data, error } = await client.auth.signUp({
        email,
        password,
        options: { data: { full_name: fullName || "" } }
      });
      if (error) throw error;
      return data;
    },
    async signIn(email, password) {
      const { data, error } = await client.auth.signInWithPassword({ email, password });
      if (error) throw error;
      return data;
    },
    async signOut() {
      const { error } = await client.auth.signOut();
      if (error) throw error;
    },
    async getSession() {
      const { data, error } = await client.auth.getSession();
      if (error) throw error;
      return data.session;
    },
    async getMyProfile() {
      const { data: { user }, error: authError } = await client.auth.getUser();
      if (authError) throw authError;
      if (!user) return null;

      const { data, error } = await client
        .from("user_profiles")
        .select("id, full_name, role")
        .eq("id", user.id)
        .single();

      if (error) throw error;
      return { user, profile: data };
    },
    onAuthStateChange(callback) {
      return client.auth.onAuthStateChange(callback);
    }
  };
})();
