import { useState } from 'react';
import { formatDate, formatTime } from '@/lib/dates';
import type { Booking } from '@/types';
import { BookingTag } from './tags';
import { BookingDetailDialog } from './BookingDetailDialog';

interface Props {
  bookings: Booking[];
  /** Name shown for each call: the client, or the expert. */
  nameOf: (b: Booking) => string;
  empty: string;
}

/** Calls inside a client's or professional's dialog. Each opens the booking on top. */
export function CallList({ bookings, nameOf, empty }: Props) {
  const [openId, setOpenId] = useState('');
  return (
    <>
      <h3 style={{ fontSize: 16, margin: '22px 0 8px' }}>Calls</h3>
      {bookings.length ? (
        <ul className="mini">
          {bookings.map((b) => (
            <li key={b.id}>
              <div className="grow">
                <b>{nameOf(b)}</b>
                <span className="clip" style={{ display: 'block' }}>
                  {b.question}
                </span>
              </div>
              <BookingTag booking={b} />
              <button type="button" className="btn btn-link btn-sm" onClick={() => setOpenId(b.id)}>
                {formatDate(b.date, { day: 'numeric', month: 'short' })}, {formatTime(b.time)}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="empty-line">{empty}</p>
      )}
      {openId && <BookingDetailDialog id={openId} onClose={() => setOpenId('')} />}
    </>
  );
}
