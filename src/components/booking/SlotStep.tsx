import { DialogBody, DialogFoot } from '@/components/ui/Dialog';
import { useSettings } from '@/hooks/useSettings';
import { formatDate, formatTime, parseYmd, toYmd } from '@/lib/dates';
import { firstName } from '@/lib/format';
import type { Expert } from '@/types';

export interface DaySlots {
  date: Date;
  times: string[];
}

interface Props {
  expert: Expert;
  days: DaySlots[];
  /** Selected day, yyyy-mm-dd. */
  day: string;
  time: string;
  rescheduling: boolean;
  onPick: (day: string, time: string) => void;
  onNext: () => void;
}

export function SlotStep({ expert, days, day, time, rescheduling, onPick, onNext }: Props) {
  const { feeText, callMinutes } = useSettings();
  const times = days.find((d) => toYmd(d.date) === day)?.times ?? [];
  return (
    <>
      <DialogBody>
        <h3 className="bk-label" id="bk-days">
          Day
        </h3>
        <div className="bk-days" role="group" aria-labelledby="bk-days">
          {days.map(({ date, times: free }) => {
            const ymd = toYmd(date);
            return (
              <button
                key={ymd}
                type="button"
                className="bk-day"
                aria-pressed={ymd === day}
                disabled={!free.length}
                onClick={() => onPick(ymd, '')}
              >
                <span>{formatDate(date, { weekday: 'short' })}</span>
                <b>{date.getDate()}</b>
                <span>{formatDate(date, { month: 'short' })}</span>
                <span className="sr-only">{free.length ? `${free.length} times free` : 'no times free'}</span>
              </button>
            );
          })}
        </div>
        <h3 className="bk-label" id="bk-times">
          Time on {formatDate(parseYmd(day), { weekday: 'long', day: 'numeric', month: 'long' })}
        </h3>
        <div className="bk-times" role="group" aria-labelledby="bk-times">
          {times.map((t) => (
            <button key={t} type="button" className="bk-time" aria-pressed={t === time} onClick={() => onPick(day, t)}>
              {formatTime(t)}
            </button>
          ))}
        </div>
        <p className="hint" style={{ marginTop: 14 }}>
          Calls last up to {callMinutes} minutes. {firstName(expert.name)} calls you at the start of your slot. Times
          are in IST.
        </p>
      </DialogBody>
      <DialogFoot>
        <span>
          <b className="figure">{feeText}</b> <span className="muted small">including GST</span>
        </span>
        <button type="button" className="btn btn-primary" disabled={!time} onClick={onNext}>
          {rescheduling ? 'Move my booking' : 'Continue'}
        </button>
      </DialogFoot>
    </>
  );
}
