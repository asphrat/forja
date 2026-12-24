import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Nav } from './components/Nav';
import { XpToast } from './components/XpToast';
import { useGame } from './lib/game';
import Character from './screens/Character';
import Season from './screens/Season';
import SeasonNew from './screens/SeasonNew';
import SeasonSummary from './screens/SeasonSummary';
import { evaluateHabits, todayKey } from './db/actions';
import { useProfile } from './lib/hooks';
import CheckinEvening from './screens/CheckinEvening';
import CheckinMorning from './screens/CheckinMorning';
import Dashboard from './screens/Dashboard';
import HabitEdit from './screens/HabitEdit';
import Home from './screens/Home';
import Messages from './screens/Messages';
import Onboarding from './screens/Onboarding';
import Player from './screens/Player';
import Predict from './screens/Predict';
import Ritual from './screens/Ritual';
import Routines from './screens/Routines';
import Session from './screens/Session';
import SessionEnd from './screens/SessionEnd';
import Settings from './screens/Settings';
import TaskDetail from './screens/TaskDetail';
import Tasks from './screens/Tasks';

/** Reavalia os hábitos ao abrir o app e quando o dia vira. */
function useDailyEvaluation(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    let last = '';
    const run = () => {
      const t = todayKey();
      if (t !== last) {
        last = t;
        void evaluateHabits(t);
      }
    };
    run();
    const onVis = () => document.visibilityState === 'visible' && run();
    document.addEventListener('visibilitychange', onVis);
    const id = setInterval(run, 60_000);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      clearInterval(id);
    };
  }, [enabled]);
}

const FULLSCREEN = [/^\/sessao\//, /^\/rotinas\/[^/]+\/player/, /^\/tarefas\/[^/]+\/prever/];

function Shell() {
  const profile = useProfile();
  const loc = useLocation();
  useDailyEvaluation(!!profile);
  const game = useGame();

  if (profile === null) return null; // carregando
  if (!profile) return <Onboarding />;

  const hideNav = FULLSCREEN.some((r) => r.test(loc.pathname));
  return (
    <>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/checkin/manha" element={<CheckinMorning />} />
        <Route path="/checkin/noite" element={<CheckinEvening />} />
        <Route path="/tarefas" element={<Tasks />} />
        <Route path="/tarefas/:id" element={<TaskDetail />} />
        <Route path="/tarefas/:id/prever" element={<Predict />} />
        <Route path="/rotinas" element={<Routines />} />
        <Route path="/rotinas/:routineId/player" element={<Player />} />
        <Route path="/habitos/:id" element={<HabitEdit />} />
        <Route path="/sessao/ritual" element={<Ritual />} />
        <Route path="/sessao/:id" element={<Session />} />
        <Route path="/sessao/:id/fim" element={<SessionEnd />} />
        <Route path="/painel" element={<Dashboard />} />
        <Route path="/ficha" element={<Character />} />
        <Route path="/tempera" element={<Season />} />
        <Route path="/tempera/nova" element={<SeasonNew />} />
        <Route path="/tempera/:id" element={<SeasonSummary />} />
        <Route path="/ajustes" element={<Settings />} />
        <Route path="/ajustes/mensagens" element={<Messages />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      {!hideNav && <Nav />}
      <XpToast game={game} />
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Shell />
    </BrowserRouter>
  );
}
