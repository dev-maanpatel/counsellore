import { Dialog, DialogBody, DialogFoot } from '@/components/ui/Dialog';
import { PROFESSIONS } from '@/data/professions';
import { useStored } from '@/hooks/useStore';
import { addDays, formatStamp, today } from '@/lib/dates';
import { formatMoney, plural } from '@/lib/format';
import { useConfirm } from '@/providers/confirm';
import { useToast } from '@/providers/toast';
import { logAction } from '@/services/audit';
import { bookingsForExpert, bookingState, isRefunded } from '@/services/bookings';
import {
  getExpert,
  getProProfile,
  getSchedule,
  getStatusNote,
  isFoundingExpert,
  reactivateExpert,
  slotsFor,
  suspendExpert,
} from '@/services/experts';
import { useAdmin } from '../AdminLayout';
import { CallList } from './CallList';
import { SubAreaList } from './SubAreaList';
import { Details } from './Table';
import { ExpertTag } from './tags';

export function ExpertDialog({ id, onClose }: { id: string; onClose: () => void }) {
  const admin = useAdmin();
  const confirm = useConfirm();
  const toast = useToast();
  const expert = useStored(() => getExpert(id));
  if (!expert) return null;

  const active = expert.status === 'active';
  const bookings = bookingsForExpert(id).reverse();
  const upcoming = bookings.filter((b) => bookingState(b) === 'upcoming').length;
  const openSlots = [1, 2, 3, 4, 5, 6, 7].reduce((n, i) => n + slotsFor(expert, addDays(today(), i)).length, 0);
  const earned = bookings
    .filter((b) => b.payment && b.status !== 'cancelled' && !isRefunded(b))
    .reduce((sum, b) => sum + b.fee, 0);
  const schedule = getSchedule(id);
  const languages = getProProfile(id)?.languages;

  const suspend = () =>
    confirm({
      title: `Suspend ${expert.name}?`,
      message: (
        <>
          They disappear from the website, nobody can book them and they cannot sign in to their dashboard.
          {upcoming > 0 && (
            <>
              {' '}
              <b>They have {plural(upcoming, 'upcoming call')}.</b> Those stay booked: move, reassign or cancel them
              from Appointments.
            </>
          )}
        </>
      ),
      reason: 'Reason (kept in the activity log)',
      yes: 'Suspend',
      danger: true,
      onYes: (reason) => {
        suspendExpert(id, reason, admin.email);
        logAction('Suspended professional', `${expert.name}: ${reason}`);
        toast(`${expert.name} is suspended`);
      },
    });
  const reactivate = () => {
    reactivateExpert(id);
    logAction('Reactivated professional', expert.name);
    toast(`${expert.name} is listed again`);
  };

  return (
    <Dialog
      wide
      title={expert.name}
      sub={[
        PROFESSIONS[expert.role].label,
        expert.joined && `joined ${formatStamp(expert.joined)}`,
        !isFoundingExpert(id) && 'approved through the portal',
      ]
        .filter(Boolean)
        .join(' · ')}
      onClose={onClose}
    >
      <DialogBody>
        <p style={{ marginBottom: 16 }}>
          <ExpertTag status={expert.status} />
        </p>
        <div className="kpis" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', marginBottom: 20 }}>
          <div className="kpi">
            <b>{upcoming}</b>
            <span>Upcoming calls</span>
          </div>
          <div className="kpi">
            <b>{openSlots}</b>
            <span>Open slots, next 7 days</span>
          </div>
          <div className="kpi">
            <b>{formatMoney(earned)}</b>
            <span>Fees collected</span>
          </div>
        </div>
        <Details
          items={[
            ['Specialisations', <SubAreaList heads={expert.specialisations} subs={expert.subs} />],
            expert.bio && ['Bio', expert.bio],
            languages && ['Languages', languages],
            [
              'Schedule',
              schedule
                ? `Set by the professional${schedule.off.length ? `, ${plural(schedule.off.length, 'day')} off` : ''}`
                : 'Default weekly pattern',
            ],
            !active && ['Suspended', getStatusNote(id)?.reason],
          ]}
        />
        <CallList bookings={bookings.slice(0, 12)} nameOf={(b) => b.client.name} empty="No calls booked yet." />
      </DialogBody>
      <DialogFoot>
        <a
          className="btn btn-ghost"
          href={`/experts?q=${encodeURIComponent(expert.name)}`}
          target="_blank"
          rel="noopener"
        >
          See their listing
        </a>
        {active ? (
          <button type="button" className="btn btn-ghost" style={{ color: 'var(--red)' }} onClick={suspend}>
            Suspend
          </button>
        ) : (
          <button type="button" className="btn btn-primary" onClick={reactivate}>
            Reactivate
          </button>
        )}
      </DialogFoot>
    </Dialog>
  );
}
