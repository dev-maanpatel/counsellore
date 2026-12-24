import { useState } from 'react';
import { CheckField, SelectField, TextAreaField, TextField } from '@/components/forms/Field';
import { Form } from '@/components/forms/Form';
import { Dialog, DialogBody, DialogFoot } from '@/components/ui/Dialog';
import { PROFESSIONS } from '@/data/professions';
import { useForm } from '@/hooks/useForm';
import { useStored } from '@/hooks/useStore';
import { formatDate, formatStamp, formatStampTime, formatTime, today, toYmd } from '@/lib/dates';
import { formatMoney, telHref } from '@/lib/format';
import { required } from '@/lib/validation';
import { useConfirm } from '@/providers/confirm';
import { useToast } from '@/providers/toast';
import { logAction } from '@/services/audit';
import { bookingState, getBooking, isRefunded, takenTimes, updateBooking } from '@/services/bookings';
import { expertName, getExpert, SLOT_TIMES } from '@/services/experts';
import type { Booking } from '@/types';
import { useAdmin } from '../AdminLayout';
import { Details } from './Table';
import { BookingTag, ExpertTag } from './tags';

const slotLabel = (b: Booking) =>
  `${formatDate(b.date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}, ${formatTime(b.time)}`;

interface Props {
  id: string;
  onClose: () => void;
}

/** Everything about one booking, with the actions an admin can take on it. */
export function BookingDetailDialog({ id, onClose }: Props) {
  const booking = useStored(() => getBooking(id));
  return booking ? <BookingDetail booking={booking} onClose={onClose} /> : null;
}

function BookingDetail({ booking: b, onClose }: { booking: Booking; onClose: () => void }) {
  const admin = useAdmin();
  const toast = useToast();
  const confirm = useConfirm();
  const [step, setStep] = useState<'move' | 'cancel' | null>(null);
  const expert = getExpert(b.expertId);
  const upcoming = bookingState(b) === 'upcoming';
  const amount = formatMoney(b.fee);

  const complete = () => {
    updateBooking(b.id, { status: 'completed', completedAt: new Date().toISOString() });
    logAction('Marked booking completed', `${b.id}, ${b.client.name}`);
    toast('Marked as completed');
  };
  const refund = () =>
    confirm({
      title: `Refund ${amount}?`,
      message: `The full fee goes back to ${b.client.name} through Razorpay. The invoice is marked refunded. This cannot be undone here.`,
      reason: 'Reason for the refund',
      yes: `Refund ${amount}`,
      danger: true,
      onYes: (reason) => {
        updateBooking(b.id, {
          refund: { status: 'refunded', at: new Date().toISOString(), by: admin.email, reason },
        });
        logAction('Refunded booking', `${b.id}, ${amount}: ${reason}`);
        toast('Refund recorded');
      },
    });

  return (
    <Dialog
      wide
      title={`${b.client.name} with ${expert?.name ?? 'a removed expert'}`}
      sub={`${slotLabel(b)} IST · ${b.minutes} minutes`}
      onClose={onClose}
    >
      <DialogBody>
        <p style={{ marginBottom: 16 }}>
          <BookingTag booking={b} />
          {b.rescheduledAt && (
            <>
              {' '}
              <span className="tag">Moved {formatStamp(b.rescheduledAt)}</span>
            </>
          )}
        </p>
        <div className="quote">
          <b>Question:</b> {b.question}
        </div>
        <Details
          items={[
            [
              'Client',
              <>
                {b.client.name}
                <br />
                <a href={`mailto:${b.client.email}`}>{b.client.email}</a> ·{' '}
                <a href={telHref(b.client.phone)}>{b.client.phone}</a>
              </>,
            ],
            [
              'Expert',
              expert ? (
                <>
                  {expert.name}, {PROFESSIONS[expert.role].label}{' '}
                  {expert.status !== 'active' && <ExpertTag status={expert.status} />}
                </>
              ) : (
                'Removed'
              ),
            ],
            ['Booking ID', b.id],
            ['Booked', formatStampTime(b.createdAt)],
            [
              'Payment',
              b.payment ? (
                <>
                  {amount} via {b.payment.method}, {b.payment.paymentId}
                  <br />
                  <a href={`/invoice?id=${b.id}&admin=1`} target="_blank" rel="noopener">
                    Invoice {b.invoiceNo}
                  </a>
                </>
              ) : (
                'Not paid'
              ),
            ],
            b.status === 'cancelled' && [
              'Cancelled',
              <>
                {formatStampTime(b.cancelledAt)} by {b.cancelledBy === 'admin' ? 'an admin' : 'the client'}
                <br />
                {b.cancelReason}
              </>,
            ],
            b.refund && [
              'Refund',
              <>
                {amount} refunded {formatStampTime(b.refund.at)}
                <br />
                {b.refund.reason}
              </>,
            ],
          ]}
        />
        <Notes booking={b} />
      </DialogBody>
      <DialogFoot>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {upcoming && (
            <>
              <button type="button" className="btn btn-ghost" onClick={() => setStep('move')}>
                Move
              </button>
              <button type="button" className="btn btn-ghost" onClick={complete}>
                Mark completed
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                style={{ color: 'var(--red)' }}
                onClick={() => setStep('cancel')}
              >
                Cancel
              </button>
            </>
          )}
          {b.payment && !isRefunded(b) && (
            <button type="button" className="btn btn-ghost" onClick={refund}>
              Refund
            </button>
          )}
        </div>
        <a className="btn btn-primary" href={telHref(b.client.phone)}>
          Call client
        </a>
      </DialogFoot>
      {step === 'move' && <MoveDialog booking={b} onClose={() => setStep(null)} />}
      {step === 'cancel' && <CancelDialog booking={b} onClose={() => setStep(null)} />}
    </Dialog>
  );
}

function Notes({ booking }: { booking: Booking }) {
  const admin = useAdmin();
  const notes = booking.adminNotes ?? [];
  const form = useForm({
    id: 'note',
    initial: { text: '' },
    rules: { text: [required('Write the note first')] },
    onSubmit: ({ text }) => {
      updateBooking(booking.id, {
        adminNotes: [...notes, { text, by: admin.email, at: new Date().toISOString() }],
      });
      logAction('Added a note to booking', booking.id);
      form.reset();
    },
  });
  return (
    <>
      <h3 style={{ fontSize: 16, margin: '22px 0 8px' }}>Internal notes</h3>
      {notes.length ? (
        <ul className="mini" style={{ marginBottom: 12 }}>
          {notes.map((n) => (
            <li key={n.at}>
              <div className="grow">
                {n.text}
                <span style={{ display: 'block' }}>
                  {n.by}, {formatStampTime(n.at)}
                </span>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="empty-line">Only admins see these notes.</p>
      )}
      <Form form={form} style={{ marginTop: 8 }}>
        <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
          <div style={{ flex: 1 }}>
            <TextField
              form={form}
              name="text"
              label="Add a note"
              hideLabel
              wrapper=""
              placeholder="Add a note, for example: called the client to confirm"
            />
          </div>
          <button className="btn btn-ghost" type="submit">
            Add note
          </button>
        </div>
      </Form>
    </>
  );
}

function CancelDialog({ booking: b, onClose }: { booking: Booking; onClose: () => void }) {
  const admin = useAdmin();
  const toast = useToast();
  const form = useForm({
    id: 'cancel',
    initial: { reason: '', refund: !!b.payment && !isRefunded(b) },
    rules: { reason: [required('Add a reason. The client sees it in their cancellation message.')] },
    onSubmit: ({ reason, refund }) => {
      const at = new Date().toISOString();
      updateBooking(b.id, {
        status: 'cancelled',
        cancelledAt: at,
        cancelledBy: 'admin',
        cancelReason: reason,
        ...(refund && {
          refund: { status: 'refunded', at, by: admin.email, reason: `Cancelled by Counsellore: ${reason}` },
        }),
      });
      logAction(`Cancelled booking${refund ? ' and refunded' : ''}`, `${b.id}, ${b.client.name}: ${reason}`);
      toast(`Call cancelled${refund ? ' and refunded' : ''}`);
      onClose();
    },
  });
  return (
    <Dialog
      title="Cancel this call?"
      sub={`${b.client.name} with ${expertName(b.expertId)}, ${slotLabel(b)}`}
      onClose={onClose}
    >
      <DialogBody>
        <Form form={form}>
          <TextAreaField form={form} name="reason" label="Reason" rows={3} />
          {b.payment && !isRefunded(b) && (
            <CheckField form={form} name="refund">
              Refund {formatMoney(b.fee)} to the client
            </CheckField>
          )}
        </Form>
      </DialogBody>
      <DialogFoot>
        <button type="button" className="btn btn-ghost" onClick={onClose}>
          Keep the booking
        </button>
        <button type="button" className="btn btn-danger" onClick={() => void form.submit()}>
          Cancel the call
        </button>
      </DialogFoot>
    </Dialog>
  );
}

function MoveDialog({ booking: b, onClose }: { booking: Booking; onClose: () => void }) {
  const toast = useToast();
  const form = useForm({
    id: 'move',
    initial: { date: b.date, time: b.time },
    rules: { date: [required('Choose a date')] },
    onSubmit: ({ date, time }) => {
      if (clash) {
        toast('Choose a time when the expert is free', 'error');
        return;
      }
      if (new Date(`${date}T${time}`) < new Date()) {
        toast('Choose a time in the future', 'error');
        return;
      }
      updateBooking(b.id, { date, time, rescheduledAt: new Date().toISOString() });
      logAction('Moved booking', `${b.id} to ${date} ${time}`);
      toast('Call moved');
      onClose();
    },
  });
  const { date, time } = form.values;
  const unchanged = date === b.date && time === b.time;
  const clash = !unchanged && takenTimes(b.expertId, date).includes(time);
  return (
    <Dialog
      title="Move this call"
      sub={`Currently ${slotLabel(b)}. The client and ${expertName(b.expertId)} should agree the new time first.`}
      onClose={onClose}
    >
      <DialogBody>
        <Form form={form} className="form-grid">
          <TextField form={form} name="date" label="New date" type="date" min={toYmd(today())} />
          <SelectField
            form={form}
            name="time"
            label="New time"
            options={SLOT_TIMES.map((t) => ({ value: t, label: formatTime(t) }))}
          />
          <p className="hint full" role="status" style={clash ? { color: 'var(--red)' } : undefined}>
            {clash ? 'The expert already has a call at that time.' : 'The expert has no other call at that time.'}
          </p>
        </Form>
      </DialogBody>
      <DialogFoot>
        <button type="button" className="btn btn-ghost" onClick={onClose}>
          Back
        </button>
        <button type="button" className="btn btn-primary" onClick={() => void form.submit()}>
          Move the call
        </button>
      </DialogFoot>
    </Dialog>
  );
}
