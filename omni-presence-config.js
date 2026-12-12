// Configuration publique OMNI (GitHub Pages).
// La clé publishable est destinée au navigateur. Ne jamais placer ici de clé secret/service_role.
window.OMNI_SUPABASE_CONFIG = {
  url: "https://wmpzaxowjddwcwppjlcb.supabase.co",
  publishableKey: "sb_publishable_NOtc_R1BeDV_4PnU5oMbpg_Ax9E5xWN",
  // Google stays disabled until OAuth is configured in Supabase Auth.
  oauthProviders: { google: false }
};
window.OMNI_PRESENCE_CONFIG = {
  supabaseUrl: window.OMNI_SUPABASE_CONFIG.url,
  supabasePublishableKey: window.OMNI_SUPABASE_CONFIG.publishableKey
};
