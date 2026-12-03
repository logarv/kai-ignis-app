import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Activity, Archive, ArrowDownToLine, Bell, BellOff, CalendarDays, Check,
  CheckCircle2, ChevronRight, Clock3, Flame, Flag, Home, Info, Layers3,
  Plus, RefreshCw, Settings, ShieldCheck, Sparkles, Target, Trash2, Trophy,
  Upload, X, Zap, Map as MapIcon, BookOpen, Dumbbell, Moon, Sunrise, Heart, Briefcase,
} from 'lucide-react';
import './styles.css';

const STORAGE_KEY = 'kai-ignis-discipline-journey-v1';
const NAV_ITEMS = [
  { id: 'today', label: 'Today', icon: Home },
  { id: 'sessions', label: 'Sessions', icon: Layers3 },
 { id: 'world', label: 'My World', icon: MapIcon },
  { id: 'settings', label: 'Settings', icon: Settings },
];
const CATEGORIES = [
  { value: 'routine', label: 'Routine', icon: Sunrise },
  { value: 'prayer', label: 'Prayer', icon: Moon },
  { value: 'fitness', label: 'Fitness', icon: Dumbbell },
  { value: 'study', label: 'Study', icon: BookOpen },
  { value: 'work', label: 'Work', icon: Briefcase },
  { value: 'health', label: 'Wellbeing', icon: Heart },
  { value: 'other', label: 'Other', icon: Target },
];

function makeId() {
  return globalThis.crypto?.randomUUID?.() || `id-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}
function dateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
function shiftDate(key, amount) {
  const [y, m, d] = key.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() + amount);
  return dateKey(date);
}
function timeMinutes(value) {
  const [h, m] = String(value || '00:00').split(':').map(Number);
  return h * 60 + m;
}
function atTime(key, value) {
  const [y, m, d] = key.split('-').map(Number);
  const [h, min] = value.split(':').map(Number);
  return new Date(y, m - 1, d, h, min, 0, 0);
}
function formatTime(value) {
  if (!value) return '';
  const [h, m] = value.split(':').map(Number);
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}
function formatDate(date = new Date()) {
  return date.toLocaleDateString('en-PK', { weekday: 'long', day: 'numeric', month: 'long' });
}
function formatCountdown(ms) {
  if (ms <= 0) return '00m';
  const total = Math.floor(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return `${h}h ${String(m).padStart(2, '0')}m`;
  if (m > 0) return `${m}m ${String(s).padStart(2, '0')}s`;
  return `${s}s`;
}
function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  if (hour < 21) return 'Good evening';
  return 'Time to wind down';
}
function emptyData() {
  return {
    version: 1,
    sessions: [],
    goals: [],
    logs: {},
    rewardPieces: [],
    notificationSent: [],
    notificationHistory: [],
  };
}
function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyData();
    const parsed = JSON.parse(raw);
    return {
      ...emptyData(),
      ...parsed,
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
      goals: Array.isArray(parsed.goals) ? parsed.goals : [],
      logs: parsed.logs && typeof parsed.logs === 'object' ? parsed.logs : {},
      rewardPieces: Array.isArray(parsed.rewardPieces) ? parsed.rewardPieces : [],
      notificationSent: Array.isArray(parsed.notificationSent) ? parsed.notificationSent : [],
      notificationHistory: Array.isArray(parsed.notificationHistory) ? parsed.notificationHistory : [],
    };
  } catch {
    return emptyData();
  }
}
function persistData(data) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); }
  catch (error) { console.error('Could not save app data:', error); }
}
function isGoalActiveOn(goal, key) {
  return goal.activeFrom <= key && (!goal.archivedFrom || key < goal.archivedFrom);
}
function completedOn(data, goalId, key) {
  return Boolean(data.logs?.[key]?.completedGoalIds?.includes(goalId));
}
function activeGoalsForSessionOn(data, sessionId, key) {
  return data.goals.filter((goal) => goal.sessionId === sessionId && isGoalActiveOn(goal, key));
}
function goalStreak(data, goal, now = new Date()) {
  const today = dateKey(now);
  if (!isGoalActiveOn(goal, today)) return 0;
  let cursor = today;
  if (!completedOn(data, goal.id, today)) {
    const end = atTime(today, goal.endTime);
    if (now >= end) return 0;
    cursor = shiftDate(today, -1);
  }
  let count = 0;
  while (cursor >= goal.activeFrom) {
    if (!isGoalActiveOn(goal, cursor) || !completedOn(data, goal.id, cursor)) break;
    count += 1;
    cursor = shiftDate(cursor, -1);
  }
  return count;
}
function sessionStreak(data, session, now = new Date()) {
  const today = dateKey(now);
  const todayGoals = activeGoalsForSessionOn(data, session.id, today);
  if (!todayGoals.length) return 0;
  const doneToday = todayGoals.every((goal) => completedOn(data, goal.id, today));
  if (!doneToday) {
    const missedToday = todayGoals.some((goal) => now >= atTime(today, goal.endTime) && !completedOn(data, goal.id, today));
    if (missedToday) return 0;
  }
  let cursor = doneToday ? today : shiftDate(today, -1);
  let count = 0;
  while (cursor >= session.startDate) {
    const goalsThatDay = activeGoalsForSessionOn(data, session.id, cursor);
    if (!goalsThatDay.length) break;
    const allDone = goalsThatDay.every((goal) => completedOn(data, goal.id, cursor));
    if (!allDone) break;
    count += 1;
    cursor = shiftDate(cursor, -1);
  }
  return count;
}
function sessionStatus(data, session, now = new Date()) {
  if (session.completedAt) return { done: session.targetDays, total: session.targetDays, missed: false, complete: true, streak: session.targetDays };
  const today = dateKey(now);
  const goals = session.completedAt ? [] : activeGoalsForSessionOn(data, session.id, today);
  if (!goals.length) return { done: 0, total: 0, missed: false, complete: false, streak: 0 };
  const done = goals.filter((goal) => completedOn(data, goal.id, today)).length;
  const missed = goals.some((goal) => now >= atTime(today, goal.endTime) && !completedOn(data, goal.id, today));
  return {
    done,
    total: goals.length,
    missed,
    complete: done === goals.length,
    streak: sessionStreak(data, session, now),
  };
}
function statusForGoal(data, goal, now = new Date()) {
  const today = dateKey(now);
  if (completedOn(data, goal.id, today)) return 'done';
  const start = atTime(today, goal.startTime);
  const end = atTime(today, goal.endTime);
  if (now < start) return 'upcoming';
  if (now <= end) return 'active';
  return 'missed';
}
function groupedGoals(data, now = new Date()) {
  const today = dateKey(now);
  const finishedSessionIds = new Set(data.sessions.filter((session) => Boolean(session.completedAt)).map((session) => session.id));
  const goals = data.goals
    .filter((goal) => isGoalActiveOn(goal, today) && !finishedSessionIds.has(goal.sessionId))
    .sort((a, b) => timeMinutes(a.startTime) - timeMinutes(b.startTime));
  const groups = new Map();
  goals.forEach((goal) => {
    const key = `${goal.startTime}-${goal.endTime}`;
    if (!groups.has(key)) groups.set(key, { key, startTime: goal.startTime, endTime: goal.endTime, goals: [] });
    groups.get(key).goals.push(goal);
  });
  return [...groups.values()].sort((a, b) => timeMinutes(a.startTime) - timeMinutes(b.startTime));
}
function categoryFor(goal) {
  return CATEGORIES.find((cat) => cat.value === goal.category) || CATEGORIES[CATEGORIES.length - 1];
}
function levelForSessions(count) {
  if (count <= 0) return { title: 'First Home', subtitle: 'Your first completed session will build the foundation.', icon: '🏡', next: 'Village' };
  if (count === 1) return { title: 'Village Founder', subtitle: 'Your first home is now part of your permanent world.', icon: '🏘️', next: 'City' };
  if (count === 2) return { title: 'City Builder', subtitle: 'Your village has grown into a city.', icon: '🏙️', next: 'Country' };
  if (count < 5) return { title: 'Country Explorer', subtitle: 'Your journey is expanding across a country.', icon: '🌄', next: 'Continent' };
  return { title: 'World Shaper', subtitle: 'Your continent is growing with every completed session.', icon: '🌍', next: 'New lands' };
}
function kaiMessage(mood, goal) {
  const title = goal?.title || 'your next goal';
  const lower = `${goal?.title || ''} ${goal?.category || ''}`.toLowerCase();
  if (mood === 'urgent') return `Time is running out. Stay with it — ${title} still needs you.`;
  if (mood === 'sad') return `One window was missed. I am still here. We rebuild from the next day.`;
  if (mood === 'celebrate') return `That is another brick in your world. Ready for the next step?`;
  if (lower.includes('gym') || lower.includes('workout') || lower.includes('exercise') || goal?.category === 'fitness') return `Let's move! Kai is warming up and Ignis is fired up for ${title}.`;
  if (lower.includes('book') || lower.includes('read') || lower.includes('study') || goal?.category === 'study') return `Focus time. Ignis is your little reading lamp — one page at a time.`;
  if (lower.includes('prayer') || lower.includes('namaz') || goal?.category === 'prayer') return `Make space for what matters. One calm, focused step.`;
  if (mood === 'active') return `${title} is in its time window. Start now and keep your promise.`;
  if (mood === 'upcoming') return `Your next step is ${title}. Get ready before its time window opens.`;
  if (mood === 'allDone') return `All today's scheduled steps are complete. Your session is secured.`;
  return `Small actions, repeated with intention, build a whole new world.`;
}

function App() {
  const [data, setData] = useState(loadData);
  const [tab, setTab] = useState('today');
  const [now, setNow] = useState(new Date());
  const [modal, setModal] = useState(null);
  const [toast, setToast] = useState('');
  const [installPrompt, setInstallPrompt] = useState(null);
  const [standalone, setStandalone] = useState(false);
  const [importInputKey, setImportInputKey] = useState(0);

  useEffect(() => { persistData(data); }, [data]);
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    setStandalone(window.matchMedia?.('(display-mode: standalone)').matches || Boolean(navigator.standalone));
    const handleInstall = (event) => { event.preventDefault(); setInstallPrompt(event); };
    window.addEventListener('beforeinstallprompt', handleInstall);
    return () => window.removeEventListener('beforeinstallprompt', handleInstall);
  }, []);
  useEffect(() => {
    if ('serviceWorker' in navigator && window.location.protocol === 'https:') {
      navigator.serviceWorker.register('/sw.js').catch((error) => console.warn('Service worker registration failed', error));
    }
  }, []);
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(''), 4200);
    return () => clearTimeout(timer);
  }, [toast]);

  const today = dateKey(now);
  const groups = useMemo(() => groupedGoals(data, now), [data, today]);
  const activeSessions = useMemo(() => data.sessions.filter((session) => !session.archivedFrom || today < session.archivedFrom), [data.sessions, today]);
  const finishedSessionIds = useMemo(() => new Set(data.sessions.filter((session) => Boolean(session.completedAt)).map((session) => session.id)), [data.sessions]);
  const todaysGoals = useMemo(() => data.goals.filter((goal) => isGoalActiveOn(goal, today) && !finishedSessionIds.has(goal.sessionId)), [data.goals, today, finishedSessionIds]);
  const completedToday = useMemo(() => todaysGoals.filter((goal) => completedOn(data, goal.id, today)).length, [todaysGoals, data, today]);
  const todaysTotal = todaysGoals.length;
  const sessionDoneCount = useMemo(() => data.sessions.filter((session) => Boolean(session.completedAt)).length, [data.sessions]);
  const pieceCount = useMemo(() => data.rewardPieces.length, [data.rewardPieces]);
  const currentTask = useMemo(() => {
    const flat = groups.flatMap((group) => group.goals.map((goal) => ({ goal, group })));
    return flat.find(({ goal }) => statusForGoal(data, goal, now) === 'active')?.goal
      || flat.find(({ goal }) => statusForGoal(data, goal, now) === 'upcoming')?.goal
      || flat.find(({ goal }) => statusForGoal(data, goal, now) === 'missed')?.goal
      || null;
  }, [groups, data, now]);
  const currentMood = useMemo(() => {
    if (groups.length && groups.every((group) => group.goals.every((goal) => statusForGoal(data, goal, now) === 'done'))) return 'allDone';
    if (groups.some((group) => group.goals.some((goal) => statusForGoal(data, goal, now) === 'active' && atTime(today, goal.endTime).getTime() - now.getTime() <= 10 * 60 * 1000))) return 'urgent';
    if (groups.some((group) => group.goals.some((goal) => statusForGoal(data, goal, now) === 'active'))) return 'active';
    if (groups.some((group) => group.goals.some((goal) => statusForGoal(data, goal, now) === 'upcoming'))) return 'upcoming';
    if (groups.some((group) => group.goals.some((goal) => statusForGoal(data, goal, now) === 'missed'))) return 'sad';
    return 'calm';
  }, [groups, data, now, today]);

  const pushNotification = useCallback(async (title, body) => {
    setToast(`${title}: ${body}`);
    try {
      if (!('Notification' in window) || Notification.permission !== 'granted') return;
      if ('serviceWorker' in navigator) {
        const registration = await navigator.serviceWorker.ready;
        await registration.showNotification(title, { body, icon: '/icons/icon-192.png', badge: '/icons/icon-192.png', tag: 'kai-ignis-alert', renotify: false });
      } else if (!/Android|iPhone|iPad/i.test(navigator.userAgent)) {
        new Notification(title, { body });
      }
    } catch (error) { console.warn('Notification could not be shown', error); }
  }, []);

  useEffect(() => {
    const minute = now.getHours() * 60 + now.getMinutes();
    const day = dateKey(now);
    groups.forEach((group) => {
      const pending = group.goals.filter((goal) => !completedOn(data, goal.id, day));
      if (!pending.length) return;
      const start = timeMinutes(group.startTime);
      const end = timeMinutes(group.endTime);
      const midpoint = Math.floor((start + end) / 2);
      const pendingNames = pending.map((g) => g.title).join(', ');
      const events = [
        { type: 'start', minute: start, title: 'Time to begin', body: `${pendingNames} — your time block has started.` },
        { type: 'mid', minute: midpoint, title: 'Midway check-in', body: `${pendingNames} — the time block is halfway through.` },
        { type: 'urgent', minute: end - 10, title: 'Ignis alert', body: `${pendingNames} — 10 minutes remain in this time block.` },
      ].filter((event, index, list) => event.minute >= start && event.minute < end && list.findIndex((item) => item.minute === event.minute) === index);
      events.forEach((event) => {
        const eventKey = `${day}:${group.key}:${event.type}`;
        if (minute === event.minute && !data.notificationSent.includes(eventKey)) {
          setData((previous) => ({
            ...previous,
            notificationSent: [...previous.notificationSent, eventKey].slice(-3000),
            notificationHistory: [{ id: makeId(), title: event.title, body: event.body, time: now.toISOString() }, ...previous.notificationHistory].slice(0, 30),
          }));
          pushNotification(event.title, event.body);
        }
      });
    });
  }, [now, groups, data.notificationSent, data, pushNotification]);

  const showToast = (message) => setToast(message);
  const addSession = (values) => {
    const session = {
      id: makeId(), name: values.name.trim(), targetDays: Number(values.targetDays), targetEndDate: values.targetEndDate || null,
      startDate: today, createdAt: new Date().toISOString(), completedAt: null,
      archivedFrom: null,
    };
    setData((prev) => ({ ...prev, sessions: [...prev.sessions, session] }));
    setModal(null);
    showToast(`Session “${session.name}” created. Now add its goals.`);
  };
  const addGoal = (values) => {
    const todayTime = now.getHours() * 60 + now.getMinutes();
    const startMins = timeMinutes(values.startTime);
    const endMins = timeMinutes(values.endTime);
    if (startMins >= endMins) { showToast('End time must be later than start time. Overnight goals are not supported in this version.'); return; }
    const activeFrom = endMins <= todayTime ? shiftDate(today, 1) : today;
    const goal = {
      id: makeId(), sessionId: values.sessionId, title: values.title.trim(), category: values.category,
      startTime: values.startTime, endTime: values.endTime,
      activeFrom, createdAt: new Date().toISOString(), archivedFrom: null,
    };
    setData((prev) => ({ ...prev, goals: [...prev.goals, goal] }));
    setModal(null);
    showToast(activeFrom === today ? `Goal “${goal.title}” added to today's timeline.` : `Goal added. Its first time window will be tomorrow.`);
  };
  const completeGoal = (goal) => {
    const status = statusForGoal(data, goal, now);
    if (status !== 'active') return;
    setData((previous) => {
      if (completedOn(previous, goal.id, today)) return previous;
      const nextLogs = { ...previous.logs, [today]: { completedGoalIds: [...(previous.logs?.[today]?.completedGoalIds || []), goal.id] } };
      const piece = { id: makeId(), goalId: goal.id, sessionId: goal.sessionId, date: today, createdAt: new Date().toISOString() };
      const next = { ...previous, logs: nextLogs, rewardPieces: [...previous.rewardPieces, piece] };
      const session = next.sessions.find((item) => item.id === goal.sessionId);
      if (session && !session.completedAt) {
        const streak = sessionStreak(next, session, now);
        if (streak >= session.targetDays) {
          next.sessions = next.sessions.map((item) => item.id === session.id ? { ...item, completedAt: new Date().toISOString() } : item);
        }
      }
      return next;
    });
    showToast(`Goal complete! Kai added a building piece for “${goal.title}”.`);
  };
  const archiveGoal = (goal) => {
    if (!window.confirm(`Archive “${goal.title}” from tomorrow? Its past history will remain saved.`)) return;
    setData((prev) => ({ ...prev, goals: prev.goals.map((item) => item.id === goal.id ? { ...item, archivedFrom: shiftDate(today, 1) } : item) }));
    showToast('Goal will leave the routine tomorrow. Its history stays saved.');
  };
  const archiveSession = (session) => {
    if (!window.confirm(`Archive “${session.name}” from tomorrow? Its history and rewards will remain saved.`)) return;
    setData((prev) => ({
      ...prev,
      sessions: prev.sessions.map((item) => item.id === session.id ? { ...item, archivedFrom: shiftDate(today, 1) } : item),
      goals: prev.goals.map((goal) => goal.sessionId === session.id ? { ...goal, archivedFrom: goal.archivedFrom || shiftDate(today, 1) } : goal),
    }));
    showToast('Session archived from tomorrow.');
  };
  const enableNotifications = async () => {
    if (!('Notification' in window)) { showToast('This browser does not support web notifications.'); return; }
    const permission = await Notification.requestPermission();
    if (permission === 'granted') showToast('Notifications enabled. Alerts work while the app is open.');
    else showToast('Notification permission was not granted.');
  };
  const installApp = async () => {
    if (!installPrompt) { showToast('Open Chrome menu on Android and choose “Install app” or “Add to Home screen”.'); return; }
    installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };
  const exportData = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `kai-ignis-backup-${today}.json`; a.click();
    URL.revokeObjectURL(url);
    showToast('Backup file exported. Keep it somewhere safe.');
  };
  const importData = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed || !Array.isArray(parsed.sessions) || !Array.isArray(parsed.goals) || typeof parsed.logs !== 'object') throw new Error('Invalid file');
        if (!window.confirm('Import this backup and replace the data currently on this device?')) return;
        setData({ ...emptyData(), ...parsed });
        showToast('Backup imported successfully.');
      } catch { showToast('This backup file is not valid.'); }
      finally { setImportInputKey((key) => key + 1); }
    };
    reader.readAsText(file);
  };
  const resetData = () => {
    if (!window.confirm('This will permanently remove all sessions, goals, streaks and world rewards from this browser. Export a backup first. Continue?')) return;
    setData(emptyData());
    showToast('Local app data cleared.');
  };

  const editableSessions = activeSessions.filter((session) => !session.completedAt);
  const sharedProps = { data, now, today, addSession, addGoal, completeGoal, archiveGoal, archiveSession, showToast, openGoalModal: (sessionId = '') => setModal({ type: 'goal', sessionId }), openSessionModal: () => setModal({ type: 'session' }) };

  return (
    <div className="app-shell">
      <header className="topbar">
        <button className="brand" onClick={() => setTab('today')} aria-label="Go to Today">
          <span className="brand-mark"><Flame size={21} /></span>
          <span><strong>KAI <em>&</em> IGNIS</strong><small>THE DISCIPLINE JOURNEY</small></span>
        </button>
        <div className="topbar-right">
          <div className="clock-chip"><Clock3 size={15} /><span>{now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</span></div>
          {!standalone && <button className="button button-quiet install-button" onClick={installApp}><ArrowDownToLine size={16} /> Install app</button>}
          <div className="avatar-mini">K</div>
        </div>
      </header>

      <div className="main-layout">
        <aside className="sidebar">
          <div className="side-label">YOUR JOURNEY</div>
          <nav className="side-nav">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return <button key={item.id} className={`nav-link ${tab === item.id ? 'active' : ''}`} onClick={() => setTab(item.id)}><Icon size={18} /><span>{item.label}</span>{tab === item.id && <span className="nav-dot" />}</button>;
            })}
          </nav>
          <div className="side-world-card">
            <div className="side-world-icon">{levelForSessions(sessionDoneCount).icon}</div>
            <div className="side-world-title">Your world</div>
            <div className="side-world-sub">{sessionDoneCount} {sessionDoneCount === 1 ? 'session' : 'sessions'} completed</div>
            <div className="mini-progress"><span style={{ width: `${Math.min(100, (sessionDoneCount % 5) * 20 || (sessionDoneCount ? 20 : 0))}%` }} /></div>
          </div>
          <div className="sidebar-footer"><ShieldCheck size={14} /> Private on this device</div>
        </aside>

        <main className="content-area">
          {tab === 'today' && <TodayPage {...sharedProps} groups={groups} mood={currentMood} currentTask={currentTask} completedToday={completedToday} todaysTotal={todaysTotal} sessionDoneCount={sessionDoneCount} pieceCount={pieceCount} />}
          {tab === 'sessions' && <SessionsPage {...sharedProps} activeSessions={activeSessions} />}
          {tab === 'world' && <WorldPage data={data} sessionDoneCount={sessionDoneCount} pieceCount={pieceCount} />}
          {tab === 'settings' && <SettingsPage enableNotifications={enableNotifications} exportData={exportData} importData={importData} resetData={resetData} importInputKey={importInputKey} showToast={showToast} standalone={standalone} />}
        </main>
      </div>

      <nav className="mobile-nav">
        {NAV_ITEMS.map((item) => { const Icon = item.icon; return <button key={item.id} className={tab === item.id ? 'active' : ''} onClick={() => setTab(item.id)}><Icon size={19} /><span>{item.label}</span></button>; })}
      </nav>

      {modal?.type === 'session' && <SessionModal onClose={() => setModal(null)} onSave={addSession} />}
      {modal?.type === 'goal' && <GoalModal sessions={editableSessions} initialSessionId={modal.sessionId} onClose={() => setModal(null)} onSave={addGoal} />}
      {toast && <div className="toast"><Sparkles size={16} /><span>{toast}</span><button onClick={() => setToast('')} aria-label="Close notification"><X size={15} /></button></div>}
      <input key={importInputKey} id="backup-import" type="file" accept="application/json,.json" hidden onChange={(event) => importData(event.target.files?.[0])} />
    </div>
  );
}

function KaiIllustration({ mood = 'calm', pose = 'neutral' }) {
  return (
    <div className={`kai-illustration mood-${mood} pose-${pose}`} aria-label={`Kai and Ignis: ${mood}`}>
      <svg viewBox="0 0 190 190" role="img">
        <defs>
          <linearGradient id="kaiJacket" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#72b9a2"/><stop offset="1" stopColor="#397e83"/></linearGradient>
          <linearGradient id="ignisFire" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#ffe99a"/><stop offset=".55" stopColor="#ff9d57"/><stop offset="1" stopColor="#f05b50"/></linearGradient>
        </defs>
        <ellipse cx="92" cy="172" rx="57" ry="10" fill="#090b14" opacity=".22" />
        <path d="M64 145l-6 22q-2 8 7 9h22l3-8-7-5 2-18M108 145l7 22q2 8-7 9H87l-3-8 7-5-2-18" fill="#28334c" stroke="#151e32" strokeWidth="3" strokeLinejoin="round" />
        <path d="M63 94q28-17 57 1l8 47q-34 19-72 0z" fill="url(#kaiJacket)" stroke="#244d59" strokeWidth="3" />
        <path d="M70 102l-19 25q-4 7 3 12l10 1 18-27M115 101l18 23q5 8-3 14l-10-1-17-25" fill="#e8b68f" stroke="#915f58" strokeWidth="3" strokeLinecap="round" />
        <path d="M77 69q16-13 34 0l10 29q-26 15-54 0z" fill="#f2c6a5" stroke="#a46d61" strokeWidth="3" />
        <ellipse cx="96" cy="61" rx="35" ry="38" fill="#f4c9a7" stroke="#a46d61" strokeWidth="3" />
        <path d="M61 58q-4-36 31-42 31-6 42 25l-9 19q-6-18-17-21-20 17-47 8z" fill="#39405a" stroke="#20263a" strokeWidth="4" strokeLinejoin="round" />
        <path d="M70 49q10-17 25-17M107 34q14 3 21 16" fill="none" stroke="#58627f" strokeWidth="5" strokeLinecap="round" />
        <path className="fitness-band" d="M64 48q30 12 64-1" fill="none" stroke="#e9a25d" strokeWidth="5" strokeLinecap="round" />
        <g className="study-glasses" fill="none" stroke="#46516a" strokeWidth="3"><circle cx="82" cy="65" r="10"/><circle cx="110" cy="65" r="10"/><path d="M92 65h8M72 62l-7-3M120 62l7-3" /></g>
        <ellipse cx="83" cy="65" rx="4" ry="5" fill="#263044" /><ellipse cx="109" cy="65" rx="4" ry="5" fill="#263044" />
        <path className="kai-mouth" d="M87 80q9 8 18 0" fill="none" stroke="#9a5557" strokeWidth="3" strokeLinecap="round" />
        <path d="M76 112l20 12 19-12" fill="none" stroke="#d6e6d8" strokeWidth="4" strokeLinecap="round" />
        <path d="M90 97l7 12 7-12" fill="#e9d6a3" />
        <g className="ignis-float">
          <path d="M143 70q-13-17 1-33 0 12 10 15 12 6 7 20-5 11-16 8-10-3-2-10z" fill="url(#ignisFire)" stroke="#dd704e" strokeWidth="2" />
          <path d="M151 57q-5 7 0 14 7 2 8-6-4-2-4-8z" fill="#fff1b1" />
          <circle cx="148" cy="67" r="1.8" fill="#59364b"/><circle cx="157" cy="67" r="1.8" fill="#59364b" />
          <path d="M149 73q4 4 8 0" fill="none" stroke="#8a4250" strokeWidth="1.5" strokeLinecap="round" />
        </g>
        <g className="sweat-drop"><path d="M133 37q-9 12 0 17 9-4 0-17z" fill="#79d5ee" /></g>
        <g className="sparkle-one"><path d="M35 61v15M27.5 68.5h15" stroke="#f9d58c" strokeWidth="3" strokeLinecap="round" /></g>
        <g className="sparkle-two"><path d="M151 113v11M145.5 118.5h11" stroke="#f9d58c" strokeWidth="2.5" strokeLinecap="round" /></g>
      </svg>
    </div>
  );
}

function PageHeading({ eyebrow, title, subtitle, action }) {
  return <div className="page-heading"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>{action}</div>;
}

function TodayPage({ data, now, today, groups, mood, currentTask, completedToday, todaysTotal, sessionDoneCount, pieceCount, completeGoal, openGoalModal, openSessionModal, showToast }) {
  const greetingText = greeting();
  const currentBlock = groups.find((group) => group.goals.some((goal) => statusForGoal(data, goal, now) === 'active'));
  const nextBlock = groups.find((group) => group.goals.some((goal) => statusForGoal(data, goal, now) === 'upcoming'));
  const block = currentBlock || nextBlock;
  let timerText = 'Your schedule is ready';
  if (block) {
    const target = atTime(today, currentBlock ? block.endTime : block.startTime);
    timerText = `${currentBlock ? 'Time left' : 'Starts in'} ${formatCountdown(target.getTime() - now.getTime())}`;
  }
  const dailyPercent = todaysTotal ? Math.round((completedToday / todaysTotal) * 100) : 0;
  const pose = currentTask?.category === 'fitness' || /gym|workout|exercise|run/i.test(currentTask?.title || '') ? 'fitness' : currentTask?.category === 'study' || /book|read|study/i.test(currentTask?.title || '') ? 'study' : currentTask?.category === 'prayer' ? 'prayer' : 'neutral';
  const activeSessionStatuses = data.sessions.filter((session) => !session.completedAt && (!session.archivedFrom || today < session.archivedFrom)).map((session) => ({ session, status: sessionStatus(data, session, now) })).filter((item) => item.status.total > 0);
  return (
    <>
      <PageHeading eyebrow="YOUR DAILY ADVENTURE" title={`${greetingText}.`} subtitle={formatDate(now)} action={<button className="button button-primary" onClick={openGoalModal}><Plus size={17} /> Add a goal</button>} />

      <section className="hero-card">
        <div className="hero-copy">
          <div className="hero-kicker"><span className="live-dot" /> KAI & IGNIS · YOUR COMPANIONS</div>
          <h2>{mood === 'urgent' ? 'The clock is moving.' : mood === 'allDone' ? 'A day well built.' : mood === 'sad' ? 'We start again.' : 'Build your next chapter.'}</h2>
          <p>{kaiMessage(mood, currentTask)}</p>
          <div className="hero-status-row">
            <span className={`mood-pill mood-pill-${mood}`}><span />{moodLabel(mood)}</span>
            <span className="hero-timer"><Clock3 size={14} /> {timerText}</span>
          </div>
        </div>
        <div className="hero-character"><KaiIllustration mood={mood} pose={pose} /><div className="companion-caption"><span className="ignis-dot" /> Kai + Ignis</div></div>
        <div className="hero-orbit orbit-one" /><div className="hero-orbit orbit-two" />
      </section>

      <div className="stats-grid">
        <StatCard icon={CheckCircle2} label="Today's progress" value={`${completedToday}/${todaysTotal}`} detail={`${dailyPercent}% of today's goals`} progress={dailyPercent} />
        <StatCard icon={Layers3} label="Active sessions" value={activeSessionStatuses.length} detail="Routines you're building" />
        <StatCard icon={Trophy} label="Sessions completed" value={sessionDoneCount} detail="Permanent world landmarks" />
        <StatCard icon={Home} label="Building pieces" value={pieceCount} detail="Earned by on-time goals" />
      </div>

      <div className="section-heading-row">
        <div><div className="eyebrow">TIME-FIRST PLANNER</div><h2>Today's timeline</h2><p>Same-time goals from different sessions share one block.</p></div>
        <button className="text-button" onClick={openSessionModal}>New session <ChevronRight size={15} /></button>
      </div>

      {groups.length === 0 ? (
        <div className="empty-card">
          <div className="empty-illustration">🧭</div>
          <h3>Your journey starts with one session</h3>
          <p>Create a routine like “Morning Session”, then add goals with their own time windows.</p>
          <button className="button button-primary" onClick={openSessionModal}><Plus size={17} /> Create your first session</button>
        </div>
      ) : (
        <div className="timeline-list">
          {groups.map((group) => <TimelineBlock key={group.key} group={group} data={data} now={now} today={today} onComplete={completeGoal} />)}
        </div>
      )}

      {activeSessionStatuses.length > 0 && <section className="session-strip-section"><div className="section-heading-row compact"><div><div className="eyebrow">SESSION CHECKPOINTS</div><h2>Your routines</h2></div></div><div className="session-strip">{activeSessionStatuses.map(({ session, status }) => <div className="session-mini-card" key={session.id}><div className="session-mini-top"><span className="session-mini-icon">{session.completedAt ? '🏆' : '🧭'}</span><span className="streak-tag"><Flame size={13} /> {status.streak} day streak</span></div><strong>{session.name}</strong><div className="session-mini-progress"><span style={{ width: `${Math.min(100, status.total ? (status.done / status.total) * 100 : 0)}%` }} /></div><small>{status.done}/{status.total} goals today · target {session.targetDays} days</small></div>)}</div></section>}
      <div className="today-footnote"><Info size={14} /> A goal can be marked done only inside its saved time window. Missed windows reset the relevant streak; no freeze is available.</div>
    </>
  );
}
function moodLabel(mood) {
  return ({ urgent: 'Urgency mode', active: 'Active mode', upcoming: 'Getting ready', sad: 'Reset mode', celebrate: 'Celebrating', allDone: 'Day secured', calm: 'Standing by' })[mood] || 'Standing by';
}
function StatCard({ icon: Icon, label, value, detail, progress }) {
  return <div className="stat-card"><div className="stat-top"><span>{label}</span><span className="stat-icon"><Icon size={17} /></span></div><div className="stat-value">{value}</div><div className="stat-detail">{detail}</div>{progress !== undefined && <div className="stat-progress"><span style={{ width: `${progress}%` }} /></div>}</div>;
}
function TimelineBlock({ group, data, now, today, onComplete }) {
  const statuses = group.goals.map((goal) => statusForGoal(data, goal, now));
  const done = statuses.filter((status) => status === 'done').length;
  const pending = group.goals.filter((goal) => !completedOn(data, goal.id, today));
  const urgent = statuses.some((status, index) => status === 'active' && atTime(today, group.endTime).getTime() - now.getTime() <= 10 * 60 * 1000 && !completedOn(data, group.goals[index].id, today));
  const active = statuses.includes('active');
  const missed = statuses.includes('missed');
  const overall = done === group.goals.length ? 'done' : missed ? 'missed' : urgent ? 'urgent' : active ? 'active' : 'upcoming';
  const start = atTime(today, group.startTime);
  const end = atTime(today, group.endTime);
  const percent = Math.max(0, Math.min(100, ((now.getTime() - start.getTime()) / (end.getTime() - start.getTime())) * 100));
  return (
    <article className={`timeline-block block-${overall}`}>
      <div className="timeline-rail"><div className={`timeline-node node-${overall}`}>{overall === 'done' ? <Check size={14} /> : overall === 'urgent' ? <Zap size={14} /> : <Clock3 size={13} />}</div><div className="timeline-line" /></div>
      <div className="timeline-content">
        <div className="block-header"><div><div className="block-time">{formatTime(group.startTime)} – {formatTime(group.endTime)}</div><div className="block-subtitle">{group.goals.length > 1 ? `${group.goals.length} goals · unified time block` : 'Scheduled time block'}</div></div><span className={`block-state state-${overall}`}>{overall === 'done' ? 'Completed' : overall === 'missed' ? 'Window missed' : overall === 'urgent' ? '10 min left' : overall === 'active' ? 'In progress' : 'Upcoming'}</span></div>
        {active && <div className="block-progress"><span style={{ width: `${percent}%` }} /></div>}
        <div className="block-goals">
          {group.goals.map((goal) => {
            const status = statusForGoal(data, goal, now);
            const category = categoryFor(goal);
            const Icon = category.icon;
            const session = data.sessions.find((item) => item.id === goal.sessionId);
            return <div className={`goal-row goal-${status}`} key={goal.id}>
              <div className={`goal-category cat-${goal.category}`}><Icon size={17} /></div>
              <div className="goal-main"><div className="goal-title-row"><strong>{goal.title}</strong><span className="goal-streak"><Flame size={12} /> {goalStreak(data, goal, now)}d</span></div><div className="goal-meta"><span>{session?.name || 'Session'}</span><span className="meta-dot">·</span><span>{category.label}</span></div>{status === 'missed' && <div className="goal-note">Time window ended. This goal's streak is reset.</div>}</div>
              <div className="goal-action">{status === 'done' ? <span className="done-check"><CheckCircle2 size={20} /> Done</span> : status === 'active' ? <button className="button button-complete" onClick={() => onComplete(goal)}><Check size={15} /> Complete</button> : status === 'upcoming' ? <span className="wait-label">Starts {formatTime(goal.startTime)}</span> : <span className="missed-label">Missed</span>}</div>
            </div>;
          })}
        </div>
        {group.goals.length > 1 && <div className="block-footer"><span><Bell size={13} /> One shared alert schedule</span><span>{done}/{group.goals.length} completed</span></div>}
      </div>
    </article>
  );
}

function SessionsPage({ data, now, today, activeSessions, openSessionModal, openGoalModal, archiveGoal, archiveSession }) {
  const [expanded, setExpanded] = useState(null);
  return <>
    <PageHeading eyebrow="ROUTINES & TARGETS" title="Your sessions" subtitle="Group related daily goals into a focused journey." action={<button className="button button-primary" onClick={openSessionModal}><Plus size={17} /> New session</button>} />
    <div className="session-explainer"><div className="explainer-icon"><Flag size={20} /></div><div><strong>One session. One shared target.</strong><p>A session day counts only when every goal scheduled in that session is completed inside its time window. Each goal still keeps its own streak and history.</p></div></div>
    {activeSessions.length === 0 ? <div className="empty-card"><div className="empty-illustration">🗺️</div><h3>No sessions yet</h3><p>Start with one routine. You can create more sessions and run them together.</p><button className="button button-primary" onClick={openSessionModal}><Plus size={17} /> Create session</button></div> : <div className="session-cards">{activeSessions.map((session) => {
      const stats = sessionStatus(data, session, now);
      const goals = session.completedAt ? [] : activeGoalsForSessionOn(data, session.id, today);
      const percent = Math.min(100, Math.round((stats.streak / session.targetDays) * 100));
      const isExpanded = expanded === session.id;
      return <article className={`session-card ${session.completedAt ? 'session-finished' : ''}`} key={session.id}>
        <div className="session-card-top"><div className="session-card-icon">{session.completedAt ? '🏆' : '🧭'}</div><div className="session-card-heading"><div className="session-card-name-row"><h3>{session.name}</h3>{session.completedAt && <span className="completed-badge">Journey complete</span>}</div><span>Started {new Date(`${session.startDate}T12:00:00`).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' })}{session.targetEndDate ? ` · Ends ${new Date(`${session.targetEndDate}T12:00:00`).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' })}` : ''}</span></div><button className="icon-button" title="Archive from tomorrow" onClick={() => archiveSession(session)}><Archive size={17} /></button></div>
        <div className="session-metrics"><div><small>Current streak</small><strong><Flame size={17} /> {stats.streak} <span>/ {session.targetDays} days</span></strong></div><div><small>{session.completedAt ? 'Journey days' : "Today's goals"}</small><strong>{stats.done}<span> / {stats.total}{session.completedAt ? ' days' : ''}</span></strong></div><div><small>Target duration</small><strong>{session.targetDays}<span> days</span></strong></div></div>
        <div className="session-progress"><div className="session-progress-label"><span>Target journey</span><strong>{percent}%</strong></div><div className="progress-track"><span style={{ width: `${percent}%` }} /></div></div>
        {stats.missed && !session.completedAt && <div className="session-warning"><Zap size={15} /> A goal missed its time window today. This session's combined streak is now 0.</div>}
        {stats.complete && !session.completedAt && <div className="session-success"><CheckCircle2 size={15} /> Every goal in this session is complete today. Session day secured!</div>}
        <div className="session-card-actions">{!session.completedAt && <><button className="text-button" onClick={() => setExpanded(isExpanded ? null : session.id)}>{isExpanded ? 'Hide goals' : `View ${goals.length} goals`} <ChevronRight className={isExpanded ? 'rotate-down' : ''} size={15} /></button><button className="text-button" onClick={() => { setExpanded(session.id); openGoalModal(session.id); }}>Add goal <Plus size={14} /></button></>}{session.completedAt && <span className="done-check"><CheckCircle2 size={17} /> Landmark permanently saved</span>}</div>
        {isExpanded && <div className="session-goal-list">{goals.length === 0 ? <p className="muted-copy">No active goals yet. Add the first one to this session.</p> : goals.map((goal) => { const Icon = categoryFor(goal).icon; return <div className="session-goal-item" key={goal.id}><span className={`tiny-category cat-${goal.category}`}><Icon size={14} /></span><span className="session-goal-text"><strong>{goal.title}</strong><small>{formatTime(goal.startTime)} – {formatTime(goal.endTime)} · {goalStreak(data, goal, now)} day goal streak</small></span><button className="icon-button icon-button-small" title="Archive from tomorrow" onClick={() => archiveGoal(goal)}><Archive size={14} /></button></div>; })}</div>}
      </article>;
    })}</div>}
    <div className="no-freeze-note"><Flame size={18} /><div><strong>No streak freeze. No money penalty.</strong><p>A missed time window resets the relevant streak. Kai and Ignis remain with you, and all past records and completed world rewards stay saved.</p></div></div>
  </>;
}

function WorldPage({ data, sessionDoneCount, pieceCount }) {
  const level = levelForSessions(sessionDoneCount);
  const finished = data.sessions.filter((session) => session.completedAt).sort((a, b) => new Date(a.completedAt) - new Date(b.completedAt));
  const homeStage = pieceCount === 0 ? 0 : pieceCount < 3 ? 1 : pieceCount < 6 ? 2 : pieceCount < 12 ? 3 : 4;
  return <>
    <PageHeading eyebrow="SAFAR · WORLD BUILDING" title="A world built by you." subtitle="Every on-time goal adds a piece. Every finished session adds a permanent landmark." />
    <section className="world-hero">
      <div className="world-hero-copy"><div className="eyebrow">YOUR CURRENT REALM</div><h2>{level.title}</h2><p>{level.subtitle}</p><div className="world-count"><strong>{sessionDoneCount}</strong><span>sessions completed</span></div><div className="world-next"><span>Next evolution</span><strong>{level.next}</strong></div></div>
      <div className="world-art"><div className="world-sun" /><div className="world-cloud cloud-a" /><div className="world-cloud cloud-b" /><div className="world-hills hill-back" /><div className="world-hills hill-front" /><div className={`world-house house-stage-${homeStage}`}><div className="house-roof" /><div className="house-body"><div className="house-window win-left" /><div className="house-door" /><div className="house-window win-right" /></div><div className="house-chimney" /></div>{sessionDoneCount >= 2 && <div className="world-city"><span>▥</span><span>▦</span><span>▥</span><span>▤</span></div>}{sessionDoneCount >= 3 && <div className="world-mountain">⛰️</div>}<div className="world-path" /></div>
    </section>
    <div className="world-stats-grid"><div className="world-stat"><span className="world-stat-icon">🧱</span><strong>{pieceCount}</strong><small>Building pieces earned</small></div><div className="world-stat"><span className="world-stat-icon">🏡</span><strong>{finished.length}</strong><small>Permanent landmarks</small></div><div className="world-stat"><span className="world-stat-icon">🌱</span><strong>{homeStage}/4</strong><small>Home growth stages</small></div></div>
    <section className="world-section"><div className="section-heading-row"><div><div className="eyebrow">YOUR SAFAR MAP</div><h2>From home to continent</h2><p>Landmarks are permanent once a session target is completed.</p></div></div><div className="journey-steps">{[
      { n: 1, title: 'Home & Village', icon: '🏡', text: 'Your first completed session creates your first home.' },
      { n: 2, title: 'City', icon: '🏙️', text: 'Your second completed session expands the village.' },
      { n: 3, title: 'Country', icon: '🌄', text: 'Sessions three and four grow your country.' },
      { n: 5, title: 'Continent', icon: '🌍', text: 'Your fifth session unlocks a continent; later sessions expand it.' },
    ].map((item) => <div className={`journey-step ${sessionDoneCount >= item.n ? 'unlocked' : ''}`} key={item.title}><div className="journey-step-icon">{item.icon}</div><div className="journey-step-copy"><strong>{item.title}</strong><small>{item.text}</small></div><div className="journey-step-state">{sessionDoneCount >= item.n ? <CheckCircle2 size={19} /> : <span>{item.n - sessionDoneCount} more</span>}</div></div>)}</div></section>
    <section className="world-section"><div className="section-heading-row"><div><div className="eyebrow">PERMANENT LANDMARKS</div><h2>Completed sessions</h2></div></div>{finished.length === 0 ? <div className="world-empty"><span>🧱</span><p>Your first landmark is waiting. Complete every goal in a session for its full target duration.</p></div> : <div className="landmark-grid">{finished.map((session, index) => <div className="landmark-card" key={session.id}><span>{index === 0 ? '🏡' : index === 1 ? '🏙️' : index < 4 ? '🌄' : '🌍'}</span><div><strong>{session.name}</strong><small>{session.targetDays}-day journey completed · {new Date(session.completedAt).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' })}</small></div><CheckCircle2 size={17} /></div>)}</div>}</section>
    <div className="world-footnote"><Info size={15} /> Building pieces and landmarks are visual rewards only. There are no coins, XP scores, money deductions or streak-freeze items.</div>
  </>;
}

function SettingsPage({ enableNotifications, exportData, importData, resetData, importInputKey, showToast, standalone }) {
  const permission = 'Notification' in window ? Notification.permission : 'unsupported';
  return <>
    <PageHeading eyebrow="APP PREFERENCES" title="Settings & backup" subtitle="Your routines are stored locally in this browser on this device." />
    <section className="settings-card"><div className="settings-card-heading"><div className="settings-icon"><Bell size={19} /></div><div><h3>Time-block alerts</h3><p>Start, halfway and 10-minute urgency alerts for each shared time block.</p></div></div><div className="settings-row"><div><strong>Browser notification permission</strong><small>{permission === 'granted' ? 'Allowed' : permission === 'denied' ? 'Blocked in browser settings' : permission === 'unsupported' ? 'Not supported in this browser' : 'Not enabled yet'}</small></div><button className="button button-secondary" onClick={enableNotifications} disabled={permission === 'granted'}>{permission === 'granted' ? <Check size={16} /> : <Bell size={16} />}{permission === 'granted' ? 'Enabled' : 'Enable alerts'}</button></div><div className="settings-note"><Info size={14} /> Important: this Vercel PWA checks alert times while the app is running. If Android closes or suspends it, exact-time alerts are not guaranteed. Native Android alarms need a separate native app/background service.</div></section>
    <section className="settings-card"><div className="settings-card-heading"><div className="settings-icon"><ShieldCheck size={19} /></div><div><h3>Privacy & data</h3><p>No account or cloud database is connected in this first version.</p></div></div><div className="settings-row"><div><strong>Local device storage</strong><small>Goals, streaks and rewards stay in this browser.</small></div><span className="privacy-badge"><ShieldCheck size={14} /> On device</span></div><div className="settings-note"><Info size={14} /> Clearing Chrome site data or uninstalling the PWA may remove app data. Export a backup regularly, especially before changing phones.</div></section>
    <section className="settings-card"><div className="settings-card-heading"><div className="settings-icon"><ArrowDownToLine size={19} /></div><div><h3>Backup & restore</h3><p>Move your sessions and history to another browser or phone.</p></div></div><div className="backup-actions"><button className="button button-secondary" onClick={exportData}><ArrowDownToLine size={16} /> Export backup</button><label className="button button-secondary" htmlFor="backup-import"><Upload size={16} /> Import backup</label></div></section>
    <section className="settings-card danger-card"><div className="settings-card-heading"><div className="settings-icon danger-icon"><Trash2 size={19} /></div><div><h3>Reset app data</h3><p>Permanently delete your local routines, history, streaks and world.</p></div></div><button className="button button-danger" onClick={resetData}><Trash2 size={16} /> Clear all local data</button></section>
    <div className="settings-version">KAI & IGNIS · VERSION 1.0 · {standalone ? 'INSTALLED PWA' : 'WEB PREVIEW'}</div>
  </>;
}

function SessionModal({ onClose, onSave }) {
  const todayKeyValue = dateKey(new Date());
  const [name, setName] = useState('Morning Session');
  const [targetDays, setTargetDays] = useState('30');
  const [custom, setCustom] = useState('');
  const [endDate, setEndDate] = useState(shiftDate(todayKeyValue, 29));
  const [error, setError] = useState('');
  const save = (event) => {
    event.preventDefault();
    let days;
    let targetEndDate = null;
    if (targetDays === 'custom') days = Number(custom);
    else if (targetDays === 'calendar') {
      if (!endDate || endDate < todayKeyValue) { setError('Choose today or a future end date.'); return; }
      const from = new Date(`${todayKeyValue}T00:00:00`);
      const to = new Date(`${endDate}T00:00:00`);
      days = Math.round((to - from) / 86400000) + 1;
      targetEndDate = endDate;
    } else days = Number(targetDays);
    if (!name.trim()) { setError('Enter a session name.'); return; }
    if (!Number.isInteger(days) || days < 1 || days > 3650) { setError('Choose a target between 1 and 3,650 days.'); return; }
    onSave({ name, targetDays: days, targetEndDate });
  };
  return <Modal title="Create a session" subtitle="A session groups goals that belong to one routine." onClose={onClose}>
    <form onSubmit={save} className="modal-form"><label>Session name<input autoFocus value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder="e.g. Morning routine" /></label><label>Journey target<select value={targetDays} onChange={(e) => setTargetDays(e.target.value)}><option value="15">15 days</option><option value="30">30 days</option><option value="60">60 days</option><option value="90">90 days</option><option value="180">180 days</option><option value="365">1 year (365 days)</option><option value="custom">Custom number of days</option><option value="calendar">Choose end date on calendar</option></select></label>{targetDays === 'custom' && <label>Number of days<input type="number" min="1" max="3650" value={custom} onChange={(e) => setCustom(e.target.value)} placeholder="e.g. 45" /></label>}{targetDays === 'calendar' && <label>Session end date<input type="date" min={todayKeyValue} value={endDate} onChange={(e) => setEndDate(e.target.value)} /></label>}<div className="modal-hint"><CalendarDays size={15} /> Your target begins today. The session's combined streak advances only when every active goal is completed on time. A missed day resets it to 0; there is no freeze.</div>{error && <div className="form-error">{error}</div>}<div className="modal-actions"><button type="button" className="button button-quiet" onClick={onClose}>Cancel</button><button type="submit" className="button button-primary">Create session <ChevronRight size={16} /></button></div></form>
  </Modal>;
}
function GoalModal({ sessions, initialSessionId = '', onClose, onSave }) {
  const [sessionId, setSessionId] = useState(initialSessionId || sessions[0]?.id || '');
  const [title, setTitle] = useState('Brush teeth');
  const [category, setCategory] = useState('routine');
  const [startTime, setStartTime] = useState('06:00');
  const [endTime, setEndTime] = useState('06:15');
  const [error, setError] = useState('');
  const save = (event) => {
    event.preventDefault();
    if (!title.trim()) { setError('Enter a goal name.'); return; }
    if (!sessionId) { setError('Choose a session.'); return; }
    if (timeMinutes(startTime) >= timeMinutes(endTime)) { setError('End time must be later than start time. Overnight goals are not supported.'); return; }
    onSave({ sessionId, title, category, startTime, endTime });
  };
  return <Modal title="Add a daily goal" subtitle="Give this goal its own time window and streak." onClose={onClose}>
    {sessions.length === 0 ? <div className="no-session-yet"><p>Create a session before adding goals.</p><button className="button button-primary" onClick={onClose}>Close</button></div> : <form onSubmit={save} className="modal-form"><label>Goal name<input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} maxLength={50} placeholder="e.g. Read 10 pages" /></label><label>Belongs to session<select value={sessionId} onChange={(e) => setSessionId(e.target.value)}>{sessions.map((session) => <option key={session.id} value={session.id}>{session.name}</option>)}</select></label><label>Goal type<select value={category} onChange={(e) => setCategory(e.target.value)}>{CATEGORIES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label><div className="time-inputs"><label>Start time<input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} /></label><label>End time<input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} /></label></div><div className="modal-hint"><Clock3 size={15} /> Same-time goals from different sessions appear together in one timeline block, but each goal keeps its own completion state and streak.</div>{error && <div className="form-error">{error}</div>}<div className="modal-actions"><button type="button" className="button button-quiet" onClick={onClose}>Cancel</button><button type="submit" className="button button-primary">Add goal <ChevronRight size={16} /></button></div></form>}
  </Modal>;
}
function Modal({ title, subtitle, children, onClose }) {
  useEffect(() => { const onKey = (e) => { if (e.key === 'Escape') onClose(); }; window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey); }, [onClose]);
  return <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}><section className="modal-card"><div className="modal-header"><div><h2>{title}</h2><p>{subtitle}</p></div><button className="icon-button" onClick={onClose} aria-label="Close"><X size={19} /></button></div>{children}</section></div>;
}

createRoot(document.getElementById('root')).render(<App />);
