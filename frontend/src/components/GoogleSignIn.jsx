import { useEffect, useRef, useState } from 'react';
import { authService } from '../services/authService.js';

let script;
function loadGoogle() {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (!script) {
    script = new Promise((resolve, reject) => {
      const tag = document.createElement('script');
      tag.src = 'https://accounts.google.com/gsi/client';
      tag.async = true;
      tag.onload = resolve;
      tag.onerror = () => { script = null; reject(new Error('Google sign-in could not load.')); };
      document.head.appendChild(tag);
    });
  }
  return script;
}

export function GoogleSignIn({ onCredential }) {
  const container = useRef(null);
  const handler = useRef(onCredential);
  handler.current = onCredential;
  const [notice, setNotice] = useState('');
  useEffect(() => {
    let active = true;
    async function initialize() {
      const { googleClientId, emailReady } = await authService.config();
      if (!active) return;
      if (!googleClientId || !emailReady) {
        setNotice(!emailReady ? 'Email verification and Google sign-in require email setup.' : 'Google sign-in is not configured yet.');
        return;
      }
      await loadGoogle();
      if (!active) return;
      const id = window.google.accounts.id;
      id.initialize({ client_id: googleClientId, callback: ({ credential }) => {
        if (active) handler.current(credential);
      } });
      id.renderButton(container.current, {
        theme: 'outline', size: 'large', shape: 'pill', text: 'continue_with',
        width: Math.min(370, container.current.clientWidth),
      });
    }
    initialize().catch(() => { if (active) setNotice('Google sign-in is unavailable.'); });
    return () => { active = false; };
  }, []);
  return <div style={{ textAlign: 'center', fontSize: 13, color: 'var(--text-muted)' }}>
    <div ref={container} style={{ display: 'grid', justifyItems: 'center' }} />
    {notice && <>
      <button type="button" disabled className="cine-btn cine-btn-secondary" style={{ width: '100%', marginBottom: 6 }}>
        Continue with Google
      </button>
      <p role="status">{notice}</p>
    </>}
  </div>;
}
