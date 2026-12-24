import { useState } from 'react';
import { TextField } from '@/components/forms/Field';
import { Form } from '@/components/forms/Form';
import { PageHead } from '@/components/layout/AppShell';
import { Switch } from '@/components/ui/Switch';
import { useForm } from '@/hooks/useForm';
import { usePageMeta } from '@/hooks/usePage';
import { useUnsavedGuard } from '@/hooks/useUnsavedGuard';
import { addDays, formatDate, formatTime, today, toYmd } from '@/lib/dates';
import { plural } from '@/lib/format';
import { required } from '@/lib/validation';
import { useToast } from '@/providers/toast';
import { takenTimes } from '@/services/bookings';
import { getSchedule, saveSchedule, SLOT_TIMES, slotsFor } from '@/services/experts';
import type { Expert, Schedule } from '@/types';
import { useExpert } from './ProLayout';

const DAYS = [
  [1, 'Mon'],
  [2, 'Tue'],
  [3, 'Wed'],
  [4, 'Thu'],
  [5, 'Fri'],
  [6, 'Sat'],
  [0, 'Sun'],
] as const;

const inAWeek = () => toYmd(addDays(today(), 7));

/** The saved schedule, or a starting point built from the slots the expert shows now. */
function startingSchedule(expert: Expert): Schedule {
  const saved = getSchedule(expert.id);
  if (saved) return { repeat: true, ...saved };
  const week: Schedule['week'] = {};
  for (let i = 1; i <= 21; i++) {
    const date = addDays(today(), i);
    const day = date.getDay();
    if (!week[day]?.length) week[day] = [...slotsFor(expert, date), ...takenTimes(expert.id, toYmd(date))].sort();
  }
  return { week, off: [], repeat: false, until: inAWeek() };
}

export function Component() {
  usePageMeta({ title: 'My schedule | Counsellore', noindex: true });
  const expert = useExpert();
  const toast = useToast();
  const [schedule, setSchedule] = useState(() => startingSchedule(expert));
  const [dirty, setDirty] = useState(false);
  useUnsavedGuard(dirty);

  const { week, off, repeat, until } = schedule;
  const openSlots = Object.values(week).reduce((n, times) => n + times.length, 0);
  const change = (patch: Partial<Schedule>) => {
    setSchedule({ ...schedule, ...patch });
    setDirty(true);
  };
  const toggleSlot = (day: number, time: string) => {
    const times = week[day] ?? [];
    change({
      week: { ...week, [day]: times.includes(time) ? times.filter((t) => t !== time) : [...times, time].sort() },
    });
  };
  const save = () => {
    const next: Schedule = { week, off, repeat, ...(!repeat && { until: inAWeek() }) };
    saveSchedule(expert.id, next);
    setSchedule(next);
    setDirty(false);
    toast(repeat ? 'Schedule saved. These slots now repeat every week.' : 'Schedule saved for the next 7 days.');
  };
  /** Days off are saved at once, together with whatever is on screen. */
  const saveDaysOff = (days: string[], message: string) => {
    const next = { ...schedule, off: days };
    saveSchedule(expert.id, next);
    setSchedule(next);
    setDirty(false);
    toast(message);
  };

  return (
    <section className="view on">
      <PageHead
        title="My schedule"
        sub="Click a slot to open or close it. Clients can only book open slots. Each call is up to 30 minutes."
      >
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-ghost" onClick={() => change({ week: {} })}>
            Close all
          </button>
          <button type="button" className="btn btn-primary" onClick={save}>
            Save schedule
          </button>
        </div>
      </PageHead>

      <div className={repeat ? 'repeat-row on' : 'repeat-row'}>
        <div>
          <b id="repeat-h">Repeat these slots every week</b>
          <span id="repeat-note">
            {repeat
              ? 'On: the same slots open every week until you change them.'
              : `Off: these slots cover only the next 7 days, until ${formatDate(until ?? inAWeek())}. Turn on to repeat them every week.`}
          </span>
        </div>
        <Switch
          aria-labelledby="repeat-h"
          aria-describedby="repeat-note"
          checked={!!repeat}
          onChange={(on) => change({ repeat: on, until: on ? undefined : inAWeek() })}
        />
      </div>

      <div className="week">
        <table>
          <caption className="sr-only">Weekly availability. Press a time to open or close it.</caption>
          <thead>
            <tr>
              <th scope="col">
                <span className="sr-only">Time</span>
              </th>
              {DAYS.map(([, label]) => (
                <th scope="col" key={label}>
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {SLOT_TIMES.map((time) => (
              <tr key={time}>
                <th scope="row">{formatTime(time)}</th>
                {DAYS.map(([day, label]) => {
                  const open = !!week[day]?.includes(time);
                  return (
                    <td key={day}>
                      <button
                        type="button"
                        className="slot-btn"
                        aria-pressed={open}
                        aria-label={`${label} ${formatTime(time)}, ${open ? 'open' : 'closed'}`}
                        onClick={() => toggleSlot(day, time)}
                      >
                        {open && 'Open'}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="hint" style={{ margin: '10px 0 24px' }} role="status">
        {plural(openSlots, 'open slot')} a week.{dirty && ' You have unsaved changes.'}
      </p>
      <DaysOff days={off} onSave={saveDaysOff} />
    </section>
  );
}

function DaysOff({ days, onSave }: { days: string[]; onSave: (days: string[], message: string) => void }) {
  const form = useForm({
    id: 'off',
    initial: { date: '' },
    rules: { date: [required('Choose a date')] },
    onSubmit: (v) => {
      onSave([...new Set([...days, v.date])].sort(), 'Day off added');
      form.reset();
    },
  });
  return (
    <div className="panel" style={{ maxWidth: 640 }}>
      <h3>Days off</h3>
      <p className="muted">No slots open on these dates.</p>
      <Form form={form} className="off-form">
        <TextField form={form} name="date" label="Date" type="date" min={toYmd(addDays(today(), 1))} />
        <button type="submit" className="btn btn-soft">
          Add day off
        </button>
      </Form>
      <ul className="off-list">
        {days.map((d) => (
          <li key={d}>
            <span>{formatDate(d, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span>
            <button
              type="button"
              className="btn btn-link btn-sm"
              onClick={() =>
                onSave(
                  days.filter((x) => x !== d),
                  'Day off removed',
                )
              }
            >
              Remove
            </button>
          </li>
        ))}
        {!days.length && <li className="muted">No days off added.</li>}
      </ul>
    </div>
  );
}
