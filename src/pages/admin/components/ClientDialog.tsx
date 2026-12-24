import { Dialog, DialogBody, DialogFoot } from '@/components/ui/Dialog';
import { useStored } from '@/hooks/useStore';
import { formatStamp, formatStampTime, timeAgo } from '@/lib/dates';
import { formatMoney, telHref } from '@/lib/format';
import { useConfirm } from '@/providers/confirm';
import { useToast } from '@/providers/toast';
import { deleteAccount, saveAccount, setUserFlag } from '@/services/accounts';
import { logAction } from '@/services/audit';
import { byDate } from '@/services/bookings';
import { getClients } from '@/services/clients';
import { expertName } from '@/services/experts';
import { getSession, signOut } from '@/services/session';
import { useAdmin } from '../AdminLayout';
import { CallList } from './CallList';
import { Details } from './Table';

export function ClientDialog({ email, onClose }: { email: string; onClose: () => void }) {
  const admin = useAdmin();
  const confirm = useConfirm();
  const toast = useToast();
  const client = useStored(getClients).find((c) => c.email === email);
  if (!client) return null;
  const { name, phone, flag, hasAccount, verified } = client;
  const shownName = name || email;
  const now = () => new Date().toISOString();

  const block = () =>
    confirm({
      title: `Block ${shownName}?`,
      message:
        'They cannot sign in or book. Calls already booked stay booked: cancel them from Appointments if needed.',
      reason: 'Reason (kept in the activity log)',
      yes: 'Block',
      danger: true,
      onYes: (reason) => {
        setUserFlag(email, { blocked: true, reason, at: now(), by: admin.email });
        logAction('Blocked client', `${email}: ${reason}`);
        toast('Client blocked');
      },
    });
  const unblock = () => {
    setUserFlag(email, null);
    logAction('Unblocked client', email);
    toast('Client unblocked');
  };
  const verify = () =>
    confirm({
      title: `Mark ${shownName} as verified?`,
      message: `Do this only if you have confirmed ${phone || 'their number'} belongs to them, for example on a call. They can then sign in without a WhatsApp code.`,
      reason: 'How you confirmed it (kept in the activity log)',
      yes: 'Mark as verified',
      onYes: (reason) => {
        saveAccount(email, { verified: true, verifiedAt: now(), verifiedBy: admin.email });
        logAction('Verified client by hand', `${email}: ${reason}`);
        toast('Marked as verified');
      },
    });
  const remove = () =>
    confirm({
      title: 'Delete this account?',
      message:
        'Their sign-in, saved profile and preferences are deleted. Booking and invoice records are kept, because the law requires us to keep tax records. This cannot be undone.',
      yes: 'Delete account',
      danger: true,
      onYes: () => {
        deleteAccount(email);
        if (getSession()?.email === email) signOut();
        logAction('Deleted client account', email);
        toast('Account deleted');
        onClose();
      },
    });

  return (
    <Dialog
      wide
      title={shownName}
      sub={
        hasAccount
          ? `Account created ${formatStamp(client.createdAt)}${
              client.lastSignIn ? ` · last signed in ${timeAgo(client.lastSignIn)}` : ''
            }`
          : 'Booked as a guest'
      }
      onClose={onClose}
    >
      <DialogBody>
        {flag?.blocked && (
          <p style={{ marginBottom: 16 }}>
            <span className="tag tag--red">Blocked</span> {formatStampTime(flag.at)}
            <br />
            <span className="muted">{flag.reason}</span>
          </p>
        )}
        <Details
          items={[
            ['Email', <a href={`mailto:${email}`}>{email}</a>],
            ['Phone', phone ? <a href={telHref(phone)}>{phone}</a> : <span className="muted">Not given</span>],
            hasAccount && [
              'WhatsApp verified',
              verified ? (
                `Yes${client.verifiedAt ? `, ${formatStampTime(client.verifiedAt)}` : ''}`
              ) : (
                <>
                  <span className="tag tag--gold">Not yet</span> They cannot sign in until they enter the code sent to
                  their WhatsApp.
                </>
              ),
            ],
            ['Paid in total', formatMoney(client.spent)],
          ]}
        />
        <CallList
          bookings={client.bookings.toSorted((a, b) => byDate(b, a))}
          nameOf={(b) => expertName(b.expertId)}
          empty="No calls booked."
        />
      </DialogBody>
      <DialogFoot>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {hasAccount && (
            <button type="button" className="btn btn-ghost" style={{ color: 'var(--red)' }} onClick={remove}>
              Delete account
            </button>
          )}
          {hasAccount && !verified && (
            <button type="button" className="btn btn-ghost" onClick={verify}>
              Mark as verified
            </button>
          )}
        </div>
        {flag?.blocked ? (
          <button type="button" className="btn btn-primary" onClick={unblock}>
            Unblock
          </button>
        ) : (
          <button type="button" className="btn btn-ghost" onClick={block}>
            Block
          </button>
        )}
      </DialogFoot>
    </Dialog>
  );
}
