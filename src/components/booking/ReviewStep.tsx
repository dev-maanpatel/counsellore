import { useState } from 'react';
import { Link } from 'react-router';
import type { BookingDetails } from '@/components/booking/DetailsStep';
import { DialogBody, DialogFoot } from '@/components/ui/Dialog';
import { useSettings } from '@/hooks/useSettings';
import { formatDate, formatTime } from '@/lib/dates';
import { createBooking } from '@/services/bookings';
import type { Booking, Expert } from '@/types';

interface Props {
  expert: Expert;
  day: string;
  time: string;
  details: BookingDetails;
  /** Booked while signed out, for an email that already has an account. */
  addedToAccount: boolean;
  onBack: () => void;
  onBooked: (booking: Booking) => void;
}

export function ReviewStep({ expert, day, time, details, addedToAccount, onBack, onBooked }: Props) {
  const { feeText } = useSettings();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const payNow = async () => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const { question, ...client } = details;
      onBooked(await createBooking({ expertId: expert.id, date: day, time, question, client }));
    } catch (e) {
      setError((e as Error).message || 'The payment did not go through. Nothing was charged. Try again.');
      setBusy(false);
    }
  };

  return (
    <>
      <DialogBody>
        <dl className="bk-summary">
          <div>
            <dt>When</dt>
            <dd>
              {formatDate(day, { weekday: 'long', day: 'numeric', month: 'long' })}, {formatTime(time)} IST
            </dd>
          </div>
          <div>
            <dt>Expert calls</dt>
            <dd>{details.phone}</dd>
          </div>
          <div>
            <dt>Invoice to</dt>
            <dd>
              {details.name}, {details.email}
            </dd>
          </div>
          <div>
            <dt>Your question</dt>
            <dd>{details.question}</dd>
          </div>
          <div className="bk-total">
            <dt>Consultation fee</dt>
            <dd>
              <b className="figure">{feeText}</b> including GST
            </dd>
          </div>
        </dl>
        {addedToAccount && (
          <p className="bk-note">
            {details.email} already has a Counsellore account. This booking will be added to it. Sign in afterwards to
            see it and its invoice.
          </p>
        )}
        <p className="hint">
          Payment is processed securely by Razorpay: cards, UPI and net banking. If the expert does not join, you get a
          full refund under our{' '}
          <Link to="/refund" target="_blank">
            refund policy
          </Link>
          .
        </p>
        {error && (
          <p className="error-text" role="alert">
            {error}
          </p>
        )}
      </DialogBody>
      <DialogFoot>
        <button type="button" className="btn btn-link" disabled={busy} onClick={onBack}>
          Edit details
        </button>
        <button type="button" className="btn btn-primary" aria-busy={busy || undefined} onClick={payNow}>
          Pay {feeText}
        </button>
      </DialogFoot>
    </>
  );
}
