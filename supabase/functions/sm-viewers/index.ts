// sm-viewers: إنشاء/تعديل/حذف حسابات القراءة فقط لـ Shift Manager (للأدمن فقط) — جدول sm_viewers
import { createClient } from 'npm:@supabase/supabase-js@2';

const ORIGINS = ['https://jannahrami.github.io'];
const OWNER = 'jannahrami@yahoo.com';
const DOMAIN = '@viewer.shiftmanager.app';
const cors = (req: Request) => { const o = req.headers.get('origin') ?? ''; return {
  'Access-Control-Allow-Origin': ORIGINS.includes(o) ? o : ORIGINS[0],
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Vary': 'Origin' }; };

Deno.serve(async (req) => {
  const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors(req), 'Content-Type': 'application/json' } });
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors(req) });
  try {
    const url = Deno.env.get('SUPABASE_URL')!;
    const token = (req.headers.get('Authorization') || '').replace('Bearer ', '');
    const caller = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: 'Bearer ' + token } } });
    const { data: { user } } = await caller.auth.getUser(token);
    if (!user || (user.email || '').toLowerCase() !== OWNER) return json({ error: 'forbidden' }, 403);
    const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false, autoRefreshToken: false } });
    const b = await req.json();

    if (b.action === 'create') {
      const username = String(b.username || '').trim().toLowerCase();
      const name = String(b.display_name || '').trim();
      const pw = String(b.password || '');
      if (!/^[a-z0-9._-]{3,30}$/.test(username)) return json({ error: 'اسم المستخدم: حروف إنجليزية وأرقام فقط (3 إلى 30)' }, 400);
      if (['admin', 'guest'].includes(username)) return json({ error: 'اسم المستخدم محجوز' }, 400);
      if (!name) return json({ error: 'اكتب اسم الموظف' }, 400);
      if (pw.length < 8) return json({ error: 'كلمة المرور 8 حروف أو أكثر' }, 400);
      const { data: cu, error: ce } = await admin.auth.admin.createUser({ email: username + DOMAIN, password: pw, email_confirm: true });
      if (ce || !cu.user) return json({ error: /already|exists|registered/i.test(ce?.message || '') ? 'اسم المستخدم مستخدم من قبل' : (ce?.message || 'تعذر إنشاء الحساب') }, 400);
      const { error: ie } = await admin.from('sm_viewers').insert({ user_id: cu.user.id, username, display_name: name });
      if (ie) { await admin.auth.admin.deleteUser(cu.user.id); return json({ error: ie.message }, 400); }
      return json({ ok: true });
    }
    if (b.action === 'update') {
      const id = String(b.user_id || '');
      const { data: row } = await admin.from('sm_viewers').select('user_id').eq('user_id', id).maybeSingle();
      if (!row) return json({ error: 'الحساب غير موجود' }, 404);
      const patch: Record<string, unknown> = {};
      if (b.display_name !== undefined) { patch.display_name = String(b.display_name).trim(); if (!patch.display_name) return json({ error: 'اكتب اسم الموظف' }, 400); }
      if (b.active !== undefined) patch.active = !!b.active;
      if (Object.keys(patch).length) { const { error } = await admin.from('sm_viewers').update(patch).eq('user_id', id); if (error) return json({ error: error.message }, 400); }
      if (b.password) {
        if (String(b.password).length < 8) return json({ error: 'كلمة المرور 8 حروف أو أكثر' }, 400);
        const { error } = await admin.auth.admin.updateUserById(id, { password: String(b.password) }); if (error) return json({ error: error.message }, 400);
      }
      return json({ ok: true });
    }
    if (b.action === 'delete') {
      const id = String(b.user_id || '');
      const { data: row } = await admin.from('sm_viewers').select('user_id').eq('user_id', id).maybeSingle();
      if (!row) return json({ error: 'الحساب غير موجود' }, 404);
      const { error } = await admin.auth.admin.deleteUser(id); if (error) return json({ error: error.message }, 400);
      return json({ ok: true });
    }
    return json({ error: 'bad action' }, 400);
  } catch (e) {
    return json({ error: String((e as Error).message || e) }, 500);
  }
});
