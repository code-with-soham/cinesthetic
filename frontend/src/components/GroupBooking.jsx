import { useState, useEffect, useRef } from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  Users,
  Ticket,
  Timer,
  MessageCircle,
  Armchair,
  Vote,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useBooking } from '../context/BookingContext.jsx';
import { apiRequest } from '../services/apiClient.js';
import { bookingService } from '../services/bookingService.js';
import { loadCheckout, openCheckout } from '../services/razorpay.js';

const rooms = '/api/groups';
const post = async (path, body = {}) => (await apiRequest(path, { method: 'POST', body })).data;
const time = (value) =>
  new Date(value).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  }) + ' IST';
const money = (n) => '₹' + Number(n).toFixed(2);

function Invite({ code }) {
  const [copy, setCopy] = useState('');
  const url = location.origin + '/#group=' + code;
  return (
    <div className="party-stack">
      <div className="party-line">
        <button
          className="cine-btn cine-btn-secondary"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(url);
              setCopy('Copied');
            } catch {
              setCopy('manual');
            }
          }}
        >
          <Copy size={15} />
          {copy === 'Copied' ? 'Copied' : 'Copy invite'}
        </button>
        <a
          className="cine-btn cine-btn-secondary"
          href={
            'https://wa.me/?text=' +
            encodeURIComponent('Join my CINESTHETIC group and vote for a show. ' + url)
          }
          target="_blank"
          rel="noopener noreferrer"
        >
          <MessageCircle size={16} /> WhatsApp
        </a>
      </div>
      {copy === 'manual' && (
        <input aria-label="Invitation link" readOnly value={url} onFocus={(e) => e.target.select()} />
      )}
      <small>Anyone with this link can join while voting is open. Share privately.</small>
    </div>
  );
}

function Ballot({ room, act, busy, block }) {
  const [budget, setBudget] = useState(room.budget ?? '');
  const [choice, setChoice] = useState(room.vote || '');
  const ready = room.count >= 2 && room.members.every((m) => m.ready);
  const saved = room.vote === choice && room.budget === Number(budget);
  return (
    <>
      <div className="party-box">
        <span className="party-label">
          <Vote size={16} /> Pick your show
        </span>
        <h3>Where and when?</h3>
        <div className="party-stack party-slots">
          {room.shows.map((s) => (
            <button
              key={s.id}
              className="party-choice"
              aria-pressed={choice === s.id}
              disabled={busy}
              onClick={() => setChoice(s.id)}
            >
              <strong>
                {time(s.start)} · {s.format}
              </strong>
              <span>
                {s.venue} · {s.hall}
              </span>
              <div className="party-line">
                <b>From {money(s.price + 4.5)}</b>
                <span>
                  {s.votes} vote{s.votes !== 1 ? 's' : ''} {choice === s.id && <Check size={16} />}
                </span>
              </div>
            </button>
          ))}
        </div>
        {!room.shows.length && <p>No upcoming show is available for this event.</p>}
        <label>
          My maximum including fees (₹)
          <input
            type="number"
            inputMode="numeric"
            min="1"
            max="100000"
            step="1"
            value={budget}
            disabled={busy}
            placeholder="Enter whole rupees"
            onChange={(e) => setBudget(e.target.value)}
          />
        </label>
        <small>Your budget stays private. Each ticket includes a ₹4.50 fee.</small>
        <button
          className="cine-btn cine-btn-primary"
          disabled={
            busy || saved || !choice || !Number.isInteger(+budget) || +budget < 1 || +budget > 100000
          }
          onClick={() => act('vote', { budget: Number(budget), showId: choice })}
        >
          {saved ? 'Vote saved' : room.vote ? 'Update vote' : 'Save my vote'}
        </button>
      </div>
      {room.host && (
        <div className="party-box">
          <span className="party-label">
            <Armchair size={16} /> Seat match
          </span>
          <p>
            {ready
              ? 'We check the most popular shows first, breaking ties by start time. Every seat must fit everyone’s budget.'
              : 'Invite a friend and wait for everyone to vote before finding adjacent seats.'}
          </p>
          <button
            className="cine-btn cine-btn-secondary"
            disabled={busy || !ready || !saved}
            onClick={() => act('suggest')}
          >
            Find seats together
          </button>
          {block === null && (
            <p role="status">
              No adjacent seats within every budget. Try another show or revise your votes.
            </p>
          )}
          {block && saved && (
            <div className="party-stack">
              <h3>
                {time(block.show.start)} · {block.show.format}
              </h3>
              <p>
                {block.show.venue} · {block.show.hall}
              </p>
              <div className="party-seatstrip">
                {block.seats.map((s) => (
                  <b key={s.id}>{s.label}</b>
                ))}
              </div>
              <p>
                {block.tier} · {money(block.amount)} each · {money(block.amount * room.count)} total
              </p>
              <small>
                Reserving closes voting. Everyone has up to five minutes to pay their share in test mode.
              </small>
              <button
                disabled={busy}
                className="cine-btn cine-btn-primary"
                onClick={() =>
                  act('lock', {
                    seats: block.seats.map((s) => s.id),
                    showId: block.show.id,
                    amount: block.amount,
                    revision: block.revision,
                  })
                }
              >
                Reserve {room.count} seats <ArrowRight size={16} />
              </button>
            </div>
          )}
        </div>
      )}
    </>
  );
}

function Countdown({ deadline }) {
  const [now, tick] = useState(Date.now);
  useEffect(() => {
    const t = setInterval(() => tick(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const left = Math.max(0, Math.ceil((Date.parse(deadline) - now) / 1000));
  return (
    <span className="party-pill">
      <Timer size={15} />
      {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')} left
    </span>
  );
}

export function GroupBooking({ code }) {
  const { currentUser, openAuthModal, authLoading, isAdmin } = useAuth();
  if (!currentUser || isAdmin)
    return (
      <div className="cine-container party-page">
        <div className="party-box">
          <span className="party-label">
            <Users size={16} /> Watch together
          </span>
          <h2>{authLoading ? 'Opening invitation…' : 'Your group invitation'}</h2>
          <p>
            Sign in with a customer account to review the invitation. Your first name will be visible after
            joining.
          </p>
          {!authLoading && !isAdmin && (
            <button className="cine-btn cine-btn-primary" onClick={() => openAuthModal('user')}>
              Sign in to continue
            </button>
          )}
        </div>
      </div>
    );
  return <RoomView key={code + currentUser.id} code={code} user={currentUser} />;
}

function RoomView({ code, user }) {
  const { setViewState, refreshMyBookings } = useBooking();
  const path = rooms + '/' + encodeURIComponent(code);
  const [room, setRoom] = useState(null);
  const [block, setBlock] = useState();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [offline, setOffline] = useState('');
  const seq = useRef(0);
  const working = useRef(false);
  const reading = useRef(false);
  const tickets = () => setViewState({ type: 'profile', activeTab: 'tickets' });
  async function load() {
    const id = ++seq.current;
    reading.current = true;
    try {
      const { data } = await apiRequest(path);
      if (seq.current !== id) return;
      setRoom(data);
      setOffline('');
    } catch (e) {
      if (seq.current === id) setOffline(e.message);
    } finally {
      if (seq.current === id) reading.current = false;
    }
  }
  useEffect(() => {
    void load();
    const timer = setInterval(() => {
      if (!reading.current && !working.current && !document.hidden) void load();
    }, 5000);
    return () => {
      seq.current++;
      clearInterval(timer);
    };
  }, []);
  useEffect(() => {
    setBlock(undefined);
  }, [room?.revision]);
  useEffect(() => {
    if (room?.stage && room.stage !== 'planning') window.scrollTo({ top: 0, behavior: 'instant' });
  }, [room?.stage]);
  async function act(action, body) {
    if (working.current) return;
    if (
      action === 'cancel' &&
      !window.confirm(
        room.stage === 'checkout'
          ? 'Cancel checkout for everyone? Captured shares will be submitted for refund.'
          : 'Close this room for everyone?',
      )
    )
      return;
    working.current = true;
    seq.current++;
    setError('');
    setBusy(true);
    try {
      if (action === 'pay') {
        await loadCheckout();
        const order = await bookingService.createOrder(room.bookingId);
        const proof = await openCheckout(order, user, { eventTitle: room.title + ' · Group share' });
        await bookingService.processPayment(room.bookingId, proof);
      } else if (action === 'sync') {
        await bookingService.syncPayment(room.bookingId);
      } else {
        const data = await post(path + '/' + action, body);
        if (action === 'suggest') setBlock(data ? { ...data, revision: room.revision } : null);
        else if (action === 'leave') {
          tickets();
          return;
        } else setRoom(data);
      }
    } catch (e) {
      setError(e.message);
      if (action === 'lock') setBlock(undefined);
    } finally {
      await load();
      if (['sync', 'pay', 'cancel', 'lock'].includes(action)) void refreshMyBookings();
      working.current = false;
      setBusy(false);
    }
  }
  const me = room?.members?.find((m) => m.me);
  const planning = room?.stage === 'planning';
  const checkout = room?.stage === 'checkout';
  const paid = room?.members?.filter((m) => m.paid).length;
  return (
    <div className="cine-container party-page">
      <div className="party-line">
        <span className="party-label">
          <Users size={17} /> Watch together
        </span>
        <button className="party-link" disabled={busy} onClick={tickets}>
          My tickets <ArrowRight size={15} />
        </button>
      </div>
      {offline && (
        <p role="alert">
          {offline}{' '}
          <button className="party-link" onClick={load}>
            Retry
          </button>
        </p>
      )}
      {!room && !offline && <p>Opening room…</p>}
      {room && (
        <>
          <header className="party-head">
            {room.poster && <img src={room.poster} alt="" />}
            <div>
              <span className="party-pill">
                {room.count} / 8 members · {room.stage}
              </span>
              <h2>{room.title}</h2>
              {room.joined && (
                <p>
                  {planning
                    ? 'Voting closes ' + time(room.expires)
                    : room.start
                      ? time(room.start) + ' · ' + room.venue
                      : 'Voting closed'}
                </p>
              )}
            </div>
          </header>
          {!room.joined && error && <p role="alert">{error}</p>}
          {!room.joined ? (
            <section className="party-box">
              {planning && room.count < 8 ? (
                <>
                  <h3>Join your friends</h3>
                  <p>
                    Vote for a show and set a private budget. Your first name, seat and payment progress
                    will be visible to members. No payment is taken when you join.
                  </p>
                  <button className="cine-btn cine-btn-primary" disabled={busy} onClick={() => act('join')}>
                    Join group
                  </button>
                </>
              ) : (
                <p>This group is full or closed to new members.</p>
              )}
            </section>
          ) : (
            <div className="party-layout">
              <aside className="party-box">
                <div className="party-line">
                  <h3>Your group</h3>
                  <span className="party-pill">
                    {planning ? room.members.filter((m) => m.ready).length + ' voted' : paid + ' paid'}
                  </span>
                </div>
                {room.members.map((m, i) => (
                  <div key={i} className="party-person">
                    <span>{m.name[0]?.toUpperCase()}</span>
                    <strong>
                      {m.name}
                      {m.me ? ' (you)' : ''}
                      {m.host ? ' · Host' : ''}
                    </strong>
                    <small>
                      {planning
                        ? m.ready
                          ? 'Voted'
                          : 'Choosing'
                        : (m.seat || '') + (checkout ? (m.paid ? ' · Paid' : ' · Due') : '')}
                    </small>
                  </div>
                ))}
                {planning && <Invite code={code} />}
                {planning && (
                  <button
                    className="party-link"
                    disabled={busy}
                    onClick={() => act(room.host ? 'cancel' : 'leave')}
                  >
                    {room.host ? 'Close room' : 'Leave group'}
                  </button>
                )}
              </aside>
              <div className="party-stack">
                {planning ? (
                  <Ballot room={room} act={act} busy={busy} block={block} />
                ) : (
                  <section className="party-box">
                    <div className="party-line">
                      <span className="party-label">
                        <Ticket size={16} /> Razorpay test mode
                      </span>
                      {checkout && <Countdown deadline={room.deadline} />}
                    </div>
                    {me.seat && (
                      <h3>
                        Seat {me.seat} · {money(room.amount)}
                      </h3>
                    )}
                    {checkout ? (
                      <>
                        <progress max={room.count} value={paid} aria-label="Payments received" />
                        <p>
                          {me.paid
                            ? 'Your share is verified. Waiting for the others.'
                            : 'Pay for your seat to join this booking.'}{' '}
                          Everyone gets a separate pass when all shares are verified.
                        </p>
                        <small>
                          If time runs out, the whole group is released and captured payments are submitted
                          for refund.
                        </small>
                        {!me.paid && (
                          <button
                            className="cine-btn cine-btn-primary"
                            disabled={busy || Date.now() >= Date.parse(room.deadline)}
                            onClick={() => act('pay')}
                          >
                            <ShieldCheck size={16} />
                            {busy ? 'Checking…' : 'Pay ' + money(room.amount) + ' · Test'}
                          </button>
                        )}
                        {!me.paid && room.hasOrder && (
                          <button
                            className="cine-btn cine-btn-secondary"
                            disabled={busy}
                            onClick={() => act('sync')}
                          >
                            Check my payment
                          </button>
                        )}
                        <button className="party-link" disabled={busy} onClick={() => act('cancel')}>
                          Cancel checkout for everyone
                        </button>
                      </>
                    ) : (
                      <>
                        <h3>
                          {room.stage === 'confirmed' ? 'Group booking confirmed' : 'Group cancelled'}
                        </h3>
                        {room.bookingStatus && <p>Your ticket · {room.bookingStatus}</p>}
                        {room.paymentStatus && (
                          <p>Your payment · {room.paymentStatus.replaceAll('_', ' ')}</p>
                        )}
                        {room.paymentStatus === 'failed' && (
                          <p role="alert">
                            Refund needs attention. Contact support with your booking reference.
                          </p>
                        )}
                        {room.hasOrder && !room.paymentStatus && (
                          <button className="party-link" disabled={busy} onClick={() => act('sync')}>
                            Check for a late payment
                          </button>
                        )}
                        <button className="cine-btn cine-btn-primary" onClick={tickets}>
                          Go to my tickets
                        </button>
                      </>
                    )}
                  </section>
                )}
                {error && <p role="alert">{error}</p>}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
