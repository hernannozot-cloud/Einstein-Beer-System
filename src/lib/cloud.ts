// Conexión con Supabase: inicio de sesión por correo y sincronización de los datos.
// Si la app se publicó sin las variables de Supabase, todo esto queda apagado y la app
// funciona como antes, solo en este navegador.
import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js';
import { engine, onLocalWrite } from './localStore';
import type { Remote, RemoteRow } from './syncEngine';

const URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;
const TABLE = 'ebs_data';

export const cloudEnabled = Boolean(URL && KEY);
const supabase: SupabaseClient | null = cloudEnabled ? createClient(URL!, KEY!) : null;

export type SyncStatus =
  | 'off'          // la app no tiene Supabase configurado
  | 'signed-out'
  | 'syncing'
  | 'synced'
  | 'pending'      // hay cambios sin subir (por ejemplo, sin internet)
  | 'not-allowed'  // el correo no está en la lista de permitidos
  | 'error';

export interface CloudState {
  status: SyncStatus;
  email?: string;
  lastSync?: Date;
  message?: string;
}

let state: CloudState = { status: cloudEnabled ? 'signed-out' : 'off' };
let session: Session | null = null;
const stateListeners = new Set<(s: CloudState) => void>();
const dataListeners = new Set<(keys: string[]) => void>();

function setState(patch: Partial<CloudState>) {
  state = { ...state, ...patch };
  stateListeners.forEach((fn) => fn(state));
}

export function getCloudState(): CloudState { return state; }
export function onCloudState(fn: (s: CloudState) => void): () => void {
  stateListeners.add(fn);
  return () => stateListeners.delete(fn);
}
/** Avisa cuando llegaron datos de otra computadora y hay que volver a leerlos. */
export function onRemoteData(fn: (keys: string[]) => void): () => void {
  dataListeners.add(fn);
  return () => dataListeners.delete(fn);
}

class NotAllowed extends Error {}

function remoteFor(client: SupabaseClient, userId: string): Remote {
  const check = (error: { code?: string; message: string } | null) => {
    if (!error) return;
    // 42501 = la política de seguridad rechazó el acceso (correo no permitido).
    if (error.code === '42501') throw new NotAllowed(error.message);
    throw new Error(error.message);
  };
  return {
    async list() {
      const allowed = await client.rpc('ebs_is_allowed');
      check(allowed.error);
      if (allowed.data !== true) throw new NotAllowed('correo no permitido');
      const { data, error } = await client.from(TABLE).select('key, data, version').eq('user_id', userId);
      check(error);
      return (data ?? []) as RemoteRow[];
    },
    async insert(key, data) {
      const { error } = await client.from(TABLE).insert({ user_id: userId, key, data, version: 1 });
      if (error?.code === '23505') return false; // otra computadora la creó primero
      check(error);
      return true;
    },
    async update(key, data, expectedVersion) {
      const { data: rows, error } = await client
        .from(TABLE)
        .update({ data, version: expectedVersion + 1 })
        .eq('user_id', userId)
        .eq('key', key)
        .eq('version', expectedVersion)
        .select('version');
      check(error);
      return (rows?.length ?? 0) > 0;
    },
  };
}

let running: Promise<void> | null = null;
let again = false;

/** Sincroniza ahora. Si ya hay una sincronización en curso, se encadena otra al terminar. */
export function syncNow(): Promise<void> {
  if (!supabase || !session) return Promise.resolve();
  if (running) { again = true; return running; }
  running = (async () => {
    do {
      again = false;
      const user = session?.user;
      if (!user) break;
      setState({ status: 'syncing', message: undefined });
      try {
        const changed = await engine.sync(user.id, remoteFor(supabase, user.id));
        if (changed.length) dataListeners.forEach((fn) => fn(changed));
        setState({ status: engine.hasPending() ? 'pending' : 'synced', lastSync: new Date() });
      } catch (e) {
        if (e instanceof NotAllowed) {
          setState({ status: 'not-allowed', message: 'Tu correo no está en la lista de permitidos.' });
        } else {
          const offline = typeof navigator !== 'undefined' && !navigator.onLine;
          setState({
            status: engine.hasPending() || offline ? 'pending' : 'error',
            message: offline ? 'Sin internet: los cambios se subirán al reconectar.' : String((e as Error).message ?? e),
          });
        }
        break;
      }
    } while (again);
  })().finally(() => { running = null; });
  return running;
}

let pushTimer: ReturnType<typeof setTimeout> | undefined;
function schedulePush() {
  if (!session) return;
  setState({ status: 'pending' });
  clearTimeout(pushTimer);
  pushTimer = setTimeout(() => void syncNow(), 1500);
}

export async function sendLoginLink(email: string): Promise<void> {
  if (!supabase) return;
  const redirect = window.location.origin + window.location.pathname;
  const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: redirect } });
  if (error) throw new Error(error.message);
}

export async function signOut(): Promise<void> {
  if (!supabase) return;
  await syncNow();
  await supabase.auth.signOut();
  engine.forgetUser();
}

let started = false;
/** Arranca la sincronización: escucha la sesión, los cambios locales y vuelve a revisar cada minuto. */
export function startCloud(): void {
  if (!supabase || started) return;
  started = true;
  supabase.auth.onAuthStateChange((_event, s) => {
    const was = session?.user.id;
    session = s;
    if (!s) { setState({ status: 'signed-out', email: undefined }); return; }
    setState({ email: s.user.email });
    if (was !== s.user.id) void syncNow();
  });
  onLocalWrite(schedulePush);
  window.addEventListener('focus', () => void syncNow());
  window.addEventListener('online', () => void syncNow());
  setInterval(() => { if (document.visibilityState === 'visible') void syncNow(); }, 60_000);
}
