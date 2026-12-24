import { createContext, useContext } from 'react';

export interface BookingRequest {
  expertId: string;
  /** Move this booking instead of making a new one. */
  rescheduleId?: string;
}

export const BookingContext = createContext<(request: BookingRequest) => void>(() => {});
/** Open the booking dialog: `openBooking({ expertId })`. */
export const useBooking = () => useContext(BookingContext);
