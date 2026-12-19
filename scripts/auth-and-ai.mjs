import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), '.env.local');
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = val;
  }
}

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  const derived = crypto.scryptSync(String(password), salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const AUTH_FILE = path.join(DATA_DIR, 'driveflow-auth.json');

export function getSupabaseConfig() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return { url: url.replace(/\/$/, ''), key };
}

export class PersistentAuthStore {
  constructor() {
    this.users = [];
    this.load();
  }

  load() {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    if (fs.existsSync(AUTH_FILE)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(AUTH_FILE, 'utf8'));
        if (Array.isArray(parsed.users)) {
          this.users = parsed.users;
        }
      } catch {}
    }
    this.seedDefaults();
  }

  save() {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(AUTH_FILE, JSON.stringify({ users: this.users }, null, 2), 'utf8');
  }

  async syncToSupabase(userRecord) {
    const cfg = getSupabaseConfig();
    if (!cfg) return;
    try {
      const resp = await fetch(`${cfg.url}/rest/v1/users?on_conflict=username`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: cfg.key,
          Authorization: `Bearer ${cfg.key}`,
          Prefer: 'resolution=merge-duplicates',
        },
        body: JSON.stringify({
          id: userRecord.id,
          username: userRecord.username,
          password_hash: userRecord.password_hash,
          role: userRecord.role,
          full_name: userRecord.full_name,
          phone: userRecord.phone || null,
          email: userRecord.email || null,
          linked_entity_id: userRecord.linked_entity_id || null,
          must_change_password: Boolean(userRecord.must_change_password),
          created_at: userRecord.created_at,
          updated_at: userRecord.updated_at,
        }),
      });
      if (!resp.ok) {
        console.warn(`[auth] Supabase user sync failed (${resp.status}) for ${userRecord.username}`);
      }
    } catch (err) {
      console.warn('[auth] Supabase user sync error:', err instanceof Error ? err.message : String(err));
    }
  }

  async loadFromSupabase() {
    const cfg = getSupabaseConfig();
    if (!cfg) return;
    try {
      const resp = await fetch(`${cfg.url}/rest/v1/users?select=*`, {
        headers: {
          apikey: cfg.key,
          Authorization: `Bearer ${cfg.key}`,
        },
      });
      if (!resp.ok) {
        console.warn(`[auth] Supabase users load failed (${resp.status})`);
        return;
      }
      const remoteUsers = await resp.json();
      if (!Array.isArray(remoteUsers)) return;

      const byUsername = new Map();
      for (const u of this.users) {
        byUsername.set(String(u.username).toLowerCase(), u);
      }
      for (const r of remoteUsers) {
        const key = String(r.username || '').toLowerCase();
        if (!key) continue;
        const local = byUsername.get(key);
        if (!local || new Date(r.updated_at || 0).getTime() >= new Date(local.updated_at || 0).getTime()) {
          byUsername.set(key, {
            id: r.id,
            username: r.username,
            password_hash: r.password_hash,
            role: r.role,
            full_name: r.full_name,
            phone: r.phone || null,
            email: r.email || null,
            linked_entity_id: r.linked_entity_id || null,
            must_change_password: Boolean(r.must_change_password),
            created_at: r.created_at,
            updated_at: r.updated_at,
          });
        }
      }

      this.users = Array.from(byUsername.values());
      this.save();

      const remoteSet = new Set(remoteUsers.map((r) => String(r.username || '').toLowerCase()));
      for (const u of this.users) {
        if (!remoteSet.has(String(u.username).toLowerCase())) {
          await this.syncToSupabase(u);
        }
      }
    } catch (err) {
      console.warn('[auth] Supabase users load error:', err instanceof Error ? err.message : String(err));
    }
  }

  seedDefaults() {
    const now = new Date().toISOString();
    const defaults = [
      {
        id: '00000000-0000-4000-8000-000000000001',
        username: 'pranav',
        password: '007',
        role: 'admin',
        full_name: 'Pranav (Admin / Owner)',
        phone: '+919845000007',
        email: 'pranav@apexdriving.local',
        linked_entity_id: null,
        must_change_password: false,
      },
      {
        id: '00000000-0000-4000-8000-000000000002',
        username: 'office',
        password: '006',
        role: 'office',
        full_name: 'Front-Desk Office',
        phone: '+919845000006',
        email: 'office@apexdriving.local',
        linked_entity_id: null,
        must_change_password: false,
      },
    ];

    let changed = false;
    for (const d of defaults) {
      if (!this.users.some((u) => u.username.toLowerCase() === d.username)) {
        const rec = {
          id: d.id,
          username: d.username,
          password_hash: hashPassword(d.password),
          role: d.role,
          full_name: d.full_name,
          phone: d.phone,
          email: d.email,
          linked_entity_id: d.linked_entity_id,
          must_change_password: d.must_change_password,
          created_at: now,
          updated_at: now,
        };
        this.users.push(rec);
        this.syncToSupabase(rec);
        changed = true;
      }
    }
    if (changed) this.save();
  }

  sanitize(u) {
    if (!u) return null;
    return {
      id: u.id,
      username: u.username,
      role: u.role,
      full_name: u.full_name,
      phone: u.phone,
      email: u.email,
      linked_entity_id: u.linked_entity_id,
      must_change_password: u.must_change_password,
      created_at: u.created_at,
      updated_at: u.updated_at,
    };
  }

  authenticate(username, password, expectedPortal) {
    const clean = String(username || '').trim().toLowerCase();
    const user = this.users.find((u) => u.username.toLowerCase() === clean);
    if (!user || !verifyPassword(password, user.password_hash)) {
      return { ok: false, error: 'Invalid username or password' };
    }
    if (expectedPortal && user.role !== String(expectedPortal).toLowerCase()) {
      return {
        ok: false,
        error: `This account belongs to the ${user.role.toUpperCase()} portal, not ${String(expectedPortal).toUpperCase()}.`,
      };
    }
    return { ok: true, user: this.sanitize(user) };
  }

  signupLearner({ username, password, full_name, phone, email }) {
    const clean = String(username || '').trim().toLowerCase();
    if (!clean || clean.length < 3) throw new Error('Username must be at least 3 characters');
    if (!password || String(password).length < 3) throw new Error('Password must be at least 3 characters');
    if (this.users.some((u) => u.username.toLowerCase() === clean)) {
      throw new Error(`Username "${clean}" is already taken`);
    }
    const now = new Date().toISOString();
    const linkedId = 'stu-' + Date.now();
    const rec = {
      id: crypto.randomUUID(),
      username: clean,
      password_hash: hashPassword(password),
      role: 'learner',
      full_name: String(full_name || clean),
      phone: phone || null,
      email: email || null,
      linked_entity_id: linkedId,
      must_change_password: false,
      created_at: now,
      updated_at: now,
    };
    this.users.push(rec);
    this.save();
    this.syncToSupabase(rec);
    return this.sanitize(rec);
  }

  provisionUser({ username, password, role, full_name, phone, email, linked_entity_id }) {
    const clean = String(username || '').trim().toLowerCase();
    if (!clean || clean.length < 3) throw new Error('Username must be at least 3 characters');
    if (!password || String(password).length < 3) throw new Error('Password must be at least 3 characters');
    if (!['instructor', 'learner'].includes(role)) throw new Error('Can only provision instructor or learner accounts');
    if (this.users.some((u) => u.username.toLowerCase() === clean)) {
      throw new Error(`Username "${clean}" is already taken`);
    }
    const now = new Date().toISOString();
    const rec = {
      id: crypto.randomUUID(),
      username: clean,
      password_hash: hashPassword(password),
      role,
      full_name: String(full_name || clean),
      phone: phone || null,
      email: email || null,
      linked_entity_id: linked_entity_id || null,
      must_change_password: true,
      created_at: now,
      updated_at: now,
    };
    this.users.push(rec);
    this.save();
    this.syncToSupabase(rec);
    return this.sanitize(rec);
  }

  resetPassword({ linked_entity_id, username, newPassword }) {
    if (!newPassword || String(newPassword).length < 3) throw new Error('New password must be at least 3 characters');
    const user = this.users.find((u) =>
      (linked_entity_id && u.linked_entity_id === linked_entity_id) ||
      (username && u.username.toLowerCase() === String(username).toLowerCase())
    );
    if (!user) throw new Error('Account not found for password reset');
    user.password_hash = hashPassword(newPassword);
    user.must_change_password = true;
    user.updated_at = new Date().toISOString();
    this.save();
    this.syncToSupabase(user);
    return this.sanitize(user);
  }

  changeOwnCredentials({ userId, currentPassword, newUsername, newPassword }) {
    const user = this.users.find((u) => u.id === userId);
    if (!user) throw new Error('User session not found');
    if (!verifyPassword(currentPassword, user.password_hash)) {
      throw new Error('Current password is incorrect');
    }
    const clean = String(newUsername || user.username).trim().toLowerCase();
    if (clean.length < 3) throw new Error('Username must be at least 3 characters');
    const duplicate = this.users.find((u) => u.id !== user.id && u.username.toLowerCase() === clean);
    if (duplicate) throw new Error(`Username "${clean}" is already in use`);
    if (newPassword && String(newPassword).length < 3) {
      throw new Error('New password must be at least 3 characters');
    }
    user.username = clean;
    if (newPassword) user.password_hash = hashPassword(newPassword);
    user.must_change_password = false;
    user.updated_at = new Date().toISOString();
    this.save();
    this.syncToSupabase(user);
    return this.sanitize(user);
  }
}

export function signSessionCookie(user) {
  const secret = process.env.SESSION_SECRET || 'driveflow-local-session-secret-2026';
  const payload = Buffer.from(JSON.stringify({
    uid: user.id,
    role: user.role,
    username: user.username,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
  })).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifySessionCookie(req, authStore) {
  const cookieHeader = req.headers.cookie || '';
  const match = cookieHeader.split(';').map((s) => s.trim()).find((s) => s.startsWith('df_session='));
  if (!match) return null;
  const token = match.slice('df_session='.length);
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;
  const secret = process.env.SESSION_SECRET || 'driveflow-local-session-secret-2026';
  const expected = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  try {
    if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!data.exp || data.exp < Date.now()) return null;
    const user = authStore.users.find((u) => u.id === data.uid);
    return user ? authStore.sanitize(user) : null;
  } catch {
    return null;
  }
}

export async function callAiDrivingCoach({ message, history, learnerContext }) {
  const apiKey = process.env.AI_CHATBOT_API_KEY;
  if (!apiKey) {
    return {
      reply: 'AI Coach is currently in offline guidance mode. Tip: For hill starts, hold the foot brake, slowly release the clutch to the bite point until the hood lifts slightly, then smoothly transition from brake to light accelerator.',
      provider: 'fallback',
    };
  }

  const systemPrompt =
    'You are DriveLog AI Driving Coach, a friendly, expert Indian driving instructor. ' +
    'Help the learner master clutch control, steering, hill starts, H-track & 8-track RTO tests, parallel/reverse parking, lane discipline, Indian traffic rules, and LL/DL preparation. ' +
    'CRITICAL RULE: Whenever the learner explicitly mentions something they want to improve or struggle with (e.g., clutch control, hill starts, reverse parking, steering, braking, lane discipline), you MUST:\n' +
    '1. Acknowledge and clearly list/summarize the exact improvement area(s) they mentioned as bullet points.\n' +
    '2. Ask explicitly: "Would you like to work on this right now?"\n' +
    '3. Offer 2-3 other helpful options (e.g., quick drill tips, related road rules, or a practice question/checklist).\n' +
    'For general driving or RTO questions, answer concisely and clearly in 3-6 bullet points. ' +
    (learnerContext ? `Learner context: ${learnerContext}` : '');

  const contents = [
    ...(Array.isArray(history) ? history.slice(-6) : []).map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: String(m.text || '') }],
    })),
    { role: 'user', parts: [{ text: String(message || '') }] },
  ];

  try {
    const resp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents,
          generationConfig: { temperature: 0.5, maxOutputTokens: 420 },
        }),
      },
    );

    if (!resp.ok) {
      throw new Error(`Provider status ${resp.status}`);
    }
    const data = await resp.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error('Empty response from AI provider');
    return { reply: text.trim(), provider: 'gemini' };
  } catch {
    return {
      reply: buildLocalCoachFallback(message),
      provider: 'fallback',
    };
  }
}

function buildLocalCoachFallback(message) {
  const q = String(message || '').toLowerCase();
  const areas = [];
  if (q.includes('clutch')) areas.push('Clutch Control & Bite-Point Modulation');
  if (q.includes('hill') || q.includes('slope') || q.includes('incline')) areas.push('Hill Start / Gradient Control (Zero Rollback)');
  if (q.includes('park') || q.includes('reverse') || q.includes('h-track')) areas.push('Reverse & Parallel Parking (H-Track Precision)');
  if (q.includes('steer') || q.includes('8-track') || q.includes('turn')) areas.push('Steering Smoothness & 8-Track Balance');
  if (q.includes('brake') || q.includes('braking')) areas.push('Smooth Braking & Stopping Distance');
  if (q.includes('lane') || q.includes('traffic')) areas.push('Lane Discipline & Traffic Awareness');

  const isStruggle = areas.length > 0 && (
    q.includes('struggle') || q.includes('improve') || q.includes('bad') ||
    q.includes('scared') || q.includes('hard') || q.includes('help') ||
    q.includes('weak') || q.includes('problem') || q.includes('master')
  );

  if (isStruggle) {
    return (
      'I noted the exact improvement area(s) you mentioned:\n' +
      areas.map((a) => `• ${a}`).join('\n') +
      '\n\nWould you like to work on this right now?\n\n' +
      'Other helpful options:\n' +
      '1. Quick 3-step practical drill you can practice in your next session\n' +
      '2. Common RTO test mistakes & road rules related to this skill\n' +
      '3. A quick self-check readiness checklist before your test'
    );
  }
  if (q.includes('hill') || q.includes('slope')) {
    return 'Hill Start (Gradient Test) Steps:\n1. Keep foot firmly on brake + press clutch fully, engage 1st gear.\n2. Slowly lift clutch until you feel the bite point (engine hums/vibrates slightly).\n3. Release brake (or handbrake) smoothly and apply gentle accelerator.\n4. Avoid rolling back even 15 cm—that is an instant RTO test fail.';
  }
  if (q.includes('8-track') || q.includes('h-track') || q.includes('parking')) {
    return 'H-Track & 8-Track RTO Tips:\n• Keep speed ultra-slow using half-clutch control—never coast in neutral.\n• Use both side mirrors to judge kerb/cone clearance.\n• Turn the steering smoothly before the apex and straighten early.\n• Never touch or knock over a track cone or stall the engine.';
  }
  if (q.includes('roundabout') || q.includes('right-of-way')) {
    return 'Roundabout Right-of-Way (India):\n• Always yield to traffic already inside the roundabout approaching from your right.\n• Signal left before exiting the roundabout.\n• Stay in your lane and check blind spots before merging.';
  }
  return 'Coach Tip: Always follow Mirror → Signal → Maneuver (MSM) before every turn or lane change, keep both hands on the wheel (9 & 3 position), and use smooth clutch-brake coordination at low speeds.';
}

export async function generateAiMockTestQuestions({ count = 5 }) {
  const apiKey = process.env.AI_CHATBOT_API_KEY;
  if (!apiKey) return { questions: [], provider: 'local' };
  const prompt =
    `Generate ${count} unique Indian RTO / Parivahan Learner Licence (LL) multiple-choice questions in JSON array format. ` +
    'Each item must have: {"id":"ai_q1","topic":"Road Rules","correctIndex":0,"en":{"question":"...","options":["...","...","...","..."],"explanation":"..."}}. ' +
    'Return ONLY valid JSON array, no markdown fences.';
  try {
    const resp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.8, maxOutputTokens: 1200 },
        }),
      },
    );
    if (!resp.ok) throw new Error('Provider error');
    const data = await resp.json();
    const raw = (data?.candidates?.[0]?.content?.parts?.[0]?.text || '').trim().replace(/^```json|```$/g, '');
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) throw new Error('Not array');
    return { questions: parsed, provider: 'gemini' };
  } catch {
    return { questions: [], provider: 'local' };
  }
}
