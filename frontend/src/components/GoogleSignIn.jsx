import { useEffect, useRef, useState } from 'react';
import { authService } from '../services/authService.js';

let script;
let initializedClient;
let receiveCredential;

function loadGoogle() {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (!script) {
    script = new Promise((resolve, reject) => {
      const tag = document.createElement('script');
      tag.src = 'https://accounts.google.com/gsi/client';
      tag.async = true;
      tag.onload = resolve;
      tag.onerror = () => {
        script = null;
        tag.remove();
        reject(new Error('Google sign-in could not load.'));
      };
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
  const [attempt, setAttempt] = useState(0);
  const [showHelp, setShowHelp] = useState(false);

  useEffect(() => {
    let active = true;
    const target = container.current;
    const receive = credential => {
      if (active && credential) handler.current(credential);
    };
    async function initialize() {
      const { googleClientId, emailReady } = await authService.config();
      if (!active) return;
      if (!googleClientId || !emailReady) {
        setNotice('Google sign-in requires email verification and is currently unavailable.');
        return;
      }
      await loadGoogle();
      if (!active) return;
      const id = window.google.accounts.id;
      // GIS is page-scoped. Route the result to the currently mounted sign-in form.
      receiveCredential = receive;
      if (initializedClient !== googleClientId) {
        id.initialize({
          client_id: googleClientId,
          use_fedcm_for_button: true,
          button_auto_select: false,
          callback: ({ credential }) => receiveCredential?.(credential),
        });
        initializedClient = googleClientId;
      }
      id.renderButton(target, {
        theme: 'outline', size: 'large', shape: 'pill', text: 'continue_with',
        width: Math.min(370, target.clientWidth),
      });
      setShowHelp(true);
    }
    initialize().catch(() => {
      if (active) setNotice('Could not load Google sign-in. Check your connection and retry.');
    });
    return () => {
      active = false;
      if (receiveCredential === receive) receiveCredential = undefined;
      target.replaceChildren();
    };
  }, [attempt]);

  return <div style={{ textAlign: 'center', fontSize: 13, color: 'var(--text-muted)' }}>
    <div ref={container} style={{ display: 'grid', justifyItems: 'center' }} />
    {notice && <>
      <p role="status">{notice}</p>
      <button type="button" className="cine-btn cine-btn-secondary" style={{ marginTop: 8 }}
        onClick={() => { setNotice(''); setAttempt(n => n + 1); }}>Retry Google sign-in</button>
    </>}
    {showHelp && <details style={{ marginTop: 10, lineHeight: 1.5 }}>
      <summary style={{ cursor: 'pointer' }}>Google window didn't open?</summary>
      <p style={{ marginTop: 6 }}>
        If Chrome shows a blocked pop-up icon in the address bar, allow pop-ups for this site and try again.
        You can also use Sign Up with email if you haven't created an account.
      </p>
    </details>}
  </div>;
}
