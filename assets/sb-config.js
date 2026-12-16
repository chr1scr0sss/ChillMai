// CHILLMAI ↔ Supabase settings. Copy the two values from Supabase → Project Settings → API:
//   url     = "Project URL"            e.g. https://abcdxyz.supabase.co
//   anonKey = "Publishable key" (sb_publishable_…) or the legacy "anon public" key. It is meant to be public;
//             the database rules in supabase/schema.sql decide what it can do.
// Never put the "secret" (sb_secret_…) or "service_role" key here.
window.CM_SUPABASE={
 url:'https://ttyvbjkoyghnmeewohoy.supabase.co',
 anonKey:'sb_publishable_mvHh50HN4MpvWXJiz12CAw_oLPil_uH',
 // printed under the signature line of the volunteer certificate (leave name '' to sign by hand)
 signer:{name:'',role:'หัวหน้าโครงการ CHILLMAI'}
}
