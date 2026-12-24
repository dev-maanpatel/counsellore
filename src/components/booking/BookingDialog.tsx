import { useState } from 'react';
import { DetailsStep, type BookingDetails } from '@/components/booking/DetailsStep';
import { DoneStep } from '@/components/booking/DoneStep';
import { ReviewStep } from '@/components/booking/ReviewStep';
import { SlotStep, type DaySlots } from '@/components/booking/SlotStep';
import { WaitlistStep } from '@/components/booking/WaitlistStep';
import { Avatar } from '@/components/experts/Avatar';
import { OtpForm } from '@/components/forms/OtpForm';
import { Dialog, DialogBody, DialogFoot } from '@/components/ui/Dialog';
import { PROFESSIONS } from '@/data/professions';
import { useStoreVersion } from '@/hooks/useStore';
import { addDays, formatTime, parseYmd, relativeDay, today, toYmd } from '@/lib/dates';
import { hashPassword } from '@/lib/password';
import { useToast } from '@/providers/toast';
import { getAccount, saveAccount } from '@/services/accounts';
import { updateBooking } from '@/services/bookings';
import { getExpert, slotsFor } from '@/services/experts';
import { getSession, signInClient } from '@/services/session';
import type { Booking, Expert } from '@/types';

const DAYS_AHEAD = 14;
type Step = 'slot' | 'details' | 'verify' | 'pay' | 'done';

const upcomingDays = (expert: Expert): DaySlots[] =>
  Array.from({ length: DAYS_AHEAD }, (_, i) => {
    const date = addDays(today(), i + 1);
    return { date, times: slotsFor(expert, date) };
  });

interface Props {
  expertId: string;
  rescheduleId?: string;
  onClose: () => void;
}

/**
 * Choose a slot, add details, verify a WhatsApp number (new clients only), review and pay.
 *
 * Who needs a code: someone not signed in whose email has no account yet. Verifying creates the
 * account and signs them in. Someone not signed in whose email already has an account books without
 * a code: the booking goes to that account, and they sign in to see it.
 */
export function BookingDialog({ expertId: firstExpert, rescheduleId, onClose }: Props) {
  useStoreVersion();
  const toast = useToast();
  const [expertId, setExpertId] = useState(firstExpert);
  const [step, setStep] = useState<Step>('slot');
  const [picked, setPicked] = useState({ day: '', time: '' });
  const [details, setDetails] = useState<BookingDetails | null>(null);
  const [booking, setBooking] = useState<Booking | null>(null);

  const expert = getExpert(expertId);
  if (!expert) return null;
  const { label, body } = PROFESSIONS[expert.role];
  const days = upcomingDays(expert);
  const firstFree = days.find((d) => d.times.length);
  const day = picked.day || (firstFree ? toYmd(firstFree.date) : '');
  const waitlist = step === 'slot' && !firstFree;

  const move = () => {
    const moved =
      rescheduleId &&
      updateBooking(rescheduleId, { date: day, time: picked.time, rescheduledAt: new Date().toISOString() });
    if (!moved) return;
    setBooking(moved);
    setStep('done');
    toast('Booking moved');
  };

  const createAccount = async (password: string) => {
    if (!details) return;
    const { name, email, phone } = details;
    const now = new Date().toISOString();
    const pw = await hashPassword(password);
    saveAccount(email, {
      name,
      phone,
      createdAt: now,
      verified: true,
      verifiedAt: now,
      lastSignIn: now,
      source: 'booking',
      ...(pw && { pw }),
    });
    signInClient({ name, email, phone });
    setStep('pay');
    toast('Number verified. Your account is ready.');
  };

  const note = waitlist
    ? 'Fully booked for the next two weeks'
    : {
        slot: rescheduleId ? 'Choose a new time' : '',
        details: `${day && relativeDay(parseYmd(day))} at ${picked.time && formatTime(picked.time)}`,
        verify: 'Verify your number and set a password',
        pay: 'Review your booking',
        done: '',
      }[step];

  return (
    <Dialog
      className="booking"
      title={expert.name}
      sub={`${label}, verified with ${body}${note && `. ${note}`}`}
      lead={<Avatar person={expert} size="lg" />}
      focusKey={expertId + step}
      onClose={onClose}
    >
      {waitlist && (
        <WaitlistStep
          key={expertId}
          expert={expert}
          onClose={onClose}
          onSwitch={(id) => {
            setExpertId(id);
            setPicked({ day: '', time: '' });
          }}
        />
      )}
      {step === 'slot' && !waitlist && (
        <SlotStep
          expert={expert}
          days={days}
          day={day}
          time={picked.time}
          rescheduling={!!rescheduleId}
          onPick={(d, time) => setPicked({ day: d, time })}
          onNext={rescheduleId ? move : () => setStep('details')}
        />
      )}
      {step === 'details' && (
        <DetailsStep
          expert={expert}
          details={details}
          onClose={onClose}
          onBack={() => setStep('slot')}
          onNext={(next) => {
            setDetails(next);
            setStep(getSession() || getAccount(next.email) ? 'pay' : 'verify');
          }}
        />
      )}
      {step === 'verify' && details && (
        <>
          <DialogBody>
            <p style={{ marginBottom: 14 }}>
              This creates your Counsellore account for <b>{details.email}</b>. Enter the code from WhatsApp and choose
              a password, so you can sign in later to see this booking and its invoice.
            </p>
            <OtpForm
              id="bk-otp"
              to={details.phone}
              submitLabel="Create account and continue"
              passwordLabel="Create a password"
              onVerified={createAccount}
              onChangeAddress={() => setStep('details')}
            />
          </DialogBody>
          <DialogFoot>
            <button type="button" className="btn btn-link" onClick={() => setStep('details')}>
              Edit details
            </button>
            <span />
          </DialogFoot>
        </>
      )}
      {step === 'pay' && details && (
        <ReviewStep
          expert={expert}
          day={day}
          time={picked.time}
          details={details}
          addedToAccount={!getSession()}
          onBack={() => setStep('details')}
          onBooked={(b) => {
            setBooking(b);
            setStep('done');
          }}
        />
      )}
      {step === 'done' && booking && (
        <DoneStep expert={expert} booking={booking} moved={!!rescheduleId} onClose={onClose} />
      )}
    </Dialog>
  );
}
