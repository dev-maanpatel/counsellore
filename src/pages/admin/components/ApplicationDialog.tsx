import { Dialog, DialogBody, DialogFoot } from '@/components/ui/Dialog';
import { PROFESSIONS } from '@/data/professions';
import { useStored } from '@/hooks/useStore';
import { formatStampTime } from '@/lib/dates';
import { telHref } from '@/lib/format';
import { useConfirm } from '@/providers/confirm';
import { useToast } from '@/providers/toast';
import { approveApplication, getApplication, rejectApplication } from '@/services/applications';
import { logAction } from '@/services/audit';
import { useAdmin } from '../AdminLayout';
import { SubAreaList } from './SubAreaList';
import { Details } from './Table';
import { DecisionTag } from './tags';

interface Props {
  reference: string;
  onClose: () => void;
  onOpenExpert: (id: string) => void;
}

export function ApplicationDialog({ reference, onClose, onOpenExpert }: Props) {
  const admin = useAdmin();
  const confirm = useConfirm();
  const toast = useToast();
  const a = useStored(() => getApplication(reference));
  if (!a) return null;
  const { label, body, short } = PROFESSIONS[a.profession];

  const approve = () =>
    confirm({
      title: `Approve ${a.name}?`,
      message: `They will be listed on the website as a verified ${label} and can sign in to the professional dashboard to open slots. Confirm you have checked their ${body} membership.`,
      yes: 'Approve and list',
      onYes: () => {
        approveApplication(a, admin.email);
        logAction('Approved professional', `${a.name} (${short}, ${a.membership})`);
        toast(`${a.name} is now listed`);
      },
    });
  const reject = () =>
    confirm({
      title: `Reject ${a.name}'s application?`,
      message: 'They will not be listed. Tell them why so they can reapply with the right details.',
      reason: 'Reason',
      reasonHint: 'For example: the membership number does not match the name on the register.',
      yes: 'Reject application',
      danger: true,
      onYes: (reason) => {
        rejectApplication(a.ref, reason, admin.email);
        logAction('Rejected application', `${a.name}: ${reason}`);
        toast('Application rejected');
        onClose();
      },
    });

  return (
    <Dialog
      wide
      title={a.name}
      sub={`${label} · applied ${formatStampTime(a.submittedAt)} · ref ${a.ref}`}
      onClose={onClose}
    >
      <DialogBody>
        {a.status !== 'pending' && (
          <p style={{ marginBottom: 16 }}>
            <DecisionTag status={a.status} /> {formatStampTime(a.decidedAt)} by {a.decidedBy}
            {a.reason && (
              <>
                <br />
                <span className="muted">{a.reason}</span>
              </>
            )}
          </p>
        )}
        <Details
          items={[
            [
              `${body} membership`,
              <>
                <b>{a.membership}</b>
                <br />
                <span className="hint">Check this number against the {body} member register before approving.</span>
              </>,
            ],
            ['Email', <a href={`mailto:${a.email}`}>{a.email}</a>],
            ['Phone', <a href={telHref(a.phone)}>{a.phone}</a>],
            ['Date of birth', a.dob],
            ['Years in practice', a.years],
            ['Languages', a.languages],
            ['Specialisations', <SubAreaList heads={a.specialisations} subs={a.subs} />],
            a.gstin && ['GSTIN', a.gstin],
            ['Bio', a.bio],
            [
              'Documents',
              a.documents.length ? (
                <>
                  <ul className="doc-list">
                    {a.documents.map((d) => (
                      <li key={d.type}>
                        <span>{d.type}</span>
                        <span className="muted">
                          {d.name}, {Math.max(1, Math.round(d.size / 1024))} KB
                        </span>
                      </li>
                    ))}
                  </ul>
                  <p className="hint" style={{ marginTop: 6 }}>
                    On the live site the files open from secure storage. This build keeps only their names.
                  </p>
                </>
              ) : (
                <span className="muted">None uploaded</span>
              ),
            ],
          ]}
        />
      </DialogBody>
      <DialogFoot>
        {a.status === 'pending' ? (
          <>
            <button type="button" className="btn btn-ghost" style={{ color: 'var(--red)' }} onClick={reject}>
              Reject
            </button>
            <button type="button" className="btn btn-primary" onClick={approve}>
              Approve and list
            </button>
          </>
        ) : (
          <>
            <span />
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => (a.expertId ? onOpenExpert(a.expertId) : onClose())}
            >
              {a.expertId ? 'Open their listing' : 'Close'}
            </button>
          </>
        )}
      </DialogFoot>
    </Dialog>
  );
}
