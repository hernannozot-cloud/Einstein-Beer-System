import { useEffect, useState } from 'react';
import {
  cloudEnabled, getCloudState, onCloudState, sendLoginLink, signOut, syncNow, type CloudState,
} from '../lib/cloud';

const STATUS_TEXT: Record<CloudState['status'], string> = {
  off: '',
  'signed-out': '',
  syncing: 'Sincronizando…',
  synced: 'Sincronizado',
  pending: 'Cambios por subir',
  'not-allowed': 'Correo no permitido',
  error: 'Error al sincronizar',
};

/** Cuadro del menú lateral para entrar con el correo y ver el estado de la sincronización. */
export function CloudPanel() {
  const [s, setS] = useState<CloudState>(getCloudState);
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  useEffect(() => onCloudState(setS), []);

  if (!cloudEnabled) return <p className="hint">Las recetas se guardan en este navegador.</p>;

  if (s.status === 'signed-out') {
    const send = async (e: React.FormEvent) => {
      e.preventDefault();
      setBusy(true); setErr('');
      try { await sendLoginLink(email.trim()); setSent(true); }
      catch (x) { setErr((x as Error).message); }
      finally { setBusy(false); }
    };
    return (
      <div className="cloud">
        <strong>☁️ Sincronizar entre computadoras</strong>
        {sent ? (
          <p className="hint">Te mandamos un enlace a <b>{email}</b>. Ábrelo en este mismo navegador.
            {' '}<button className="link" onClick={() => setSent(false)}>Usar otro correo</button></p>
        ) : (
          <form onSubmit={send}>
            <input type="email" required placeholder="tu correo" value={email} onChange={(e) => setEmail(e.target.value)} />
            <button className="primary" disabled={busy}>{busy ? 'Enviando…' : 'Entrar con enlace'}</button>
          </form>
        )}
        {err && <p className="hint error">{err}</p>}
        <p className="hint">Sin sesión, todo se guarda solo en este navegador.</p>
      </div>
    );
  }

  return (
    <div className="cloud">
      <strong>☁️ {s.email}</strong>
      <p className={`hint sync-${s.status}`}>
        {STATUS_TEXT[s.status]}
        {s.status === 'synced' && s.lastSync && ` · ${s.lastSync.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`}
      </p>
      {s.message && <p className="hint">{s.message}</p>}
      <div className="row">
        <button onClick={() => void syncNow()} disabled={s.status === 'syncing'}>Sincronizar ahora</button>
        <button onClick={() => void signOut()}>Salir</button>
      </div>
    </div>
  );
}
