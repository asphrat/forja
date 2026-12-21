import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Card, Scale, Screen, Section } from '../components/ui';
import { message, saveJournal, todayKey } from '../db/actions';
import { db } from '../db/schema';
import { focusMinutes } from '../engine/focusScore';
import { minutes } from '../lib/format';
import { useProfile } from '../lib/hooks';

export default function CheckinEvening() {
  const nav = useNavigate();
  const profile = useProfile();
  const today = todayKey();
  const data = useLiveQuery(async () => {
    const journal = await db.journal.get(today);
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const sessions = await db.focusSessions.where('startedAt').aboveOrEqual(start.getTime()).toArray();
    const tasks = await db.tasks.bulkGet(journal?.priorities ?? []);
    const logs = await db.habitLogs.where('date').equals(today).toArray();
    return { journal, sessions, tasks: tasks.filter((t) => !!t), logs };
  }, [today]);
  const [mood, setMood] = useState<number>();
  const [review, setReview] = useState('');
  const [gratitude, setGratitude] = useState('');
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (data && !loaded) {
      setMood(data.journal?.mood);
      setReview(data.journal?.review ?? '');
      setGratitude(data.journal?.gratitude ?? '');
      setLoaded(true);
    }
  }, [data, loaded]);

  if (!profile || !data) return null;
  const done = data.logs.filter((l) => l.status === 'feito' || l.status === 'minimo').length;

  return (
    <Screen title="Check-in da noite" back>
      <p className="text-stone-300">{message(profile, 'checkin_noite')}</p>

      <Card className="mt-4 grid grid-cols-3 text-center">
        <div>
          <div className="text-xl font-semibold">{minutes(focusMinutes(data.sessions))}</div>
          <div className="text-xs text-stone-400">de foco</div>
        </div>
        <div>
          <div className="text-xl font-semibold">{done}</div>
          <div className="text-xs text-stone-400">hábitos</div>
        </div>
        <div>
          <div className="text-xl font-semibold">
            {data.tasks.filter((t) => t.completed).length}/{data.tasks.length}
          </div>
          <div className="text-xs text-stone-400">prioridades</div>
        </div>
      </Card>

      <Section title="Humor">
        <Scale min={1} max={5} value={mood} onChange={setMood} low="pesado" high="ótimo" />
      </Section>
      <Section title="Uma linha sobre o dia">
        <textarea className="input" rows={3} value={review} onChange={(e) => setReview(e.target.value)} placeholder="O que funcionou? O que atrapalhou?" />
      </Section>
      <Section title="Gratidão">
        <input className="input" value={gratitude} onChange={(e) => setGratitude(e.target.value)} placeholder="Uma coisa boa de hoje" />
      </Section>

      <Button
        block
        className="mt-6"
        onClick={async () => {
          await saveJournal(today, { mood, review, gratitude, eveningAt: Date.now() });
          nav('/');
        }}
      >
        Fechar o dia
      </Button>
    </Screen>
  );
}
