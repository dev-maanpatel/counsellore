import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { Avatar } from '@/components/experts/Avatar';
import { EmptyState } from '@/components/ui/EmptyState';
import { PROFESSIONS, ROLES } from '@/data/professions';
import { useStored } from '@/hooks/useStore';
import { formatStamp, formatTime, relativeDay, timeAgo } from '@/lib/dates';
import { matches, plural } from '@/lib/format';
import { getApplications } from '@/services/applications';
import { bookingsForExpert, bookingState } from '@/services/bookings';
import { getAllExperts, nextSlot } from '@/services/experts';
import type { Application, Expert } from '@/types';
import { AdminPage } from './components/AdminPage';
import { ApplicationDialog } from './components/ApplicationDialog';
import { ExpertDialog } from './components/ExpertDialog';
import { FilterSelect, SearchBox, Tabs } from './components/filters';
import { ClickableRow, Table } from './components/Table';
import { DecisionTag, ExpertTag } from './components/tags';
import { useFilters } from './useFilters';

const TABS = ['applications', 'listed', 'decided'] as const;

export function Component() {
  const { tab: tabParam } = useParams();
  const tab = TABS.find((t) => t === tabParam) ?? 'applications';
  const navigate = useNavigate();
  const applications = useStored(getApplications);
  const experts = getAllExperts();
  const [{ query, role }, change] = useFilters('professionals', { query: '', role: '' });
  const [openRef, setOpenRef] = useState('');
  const [openExpert, setOpenExpert] = useState('');

  const pending = applications.filter((a) => a.status === 'pending');
  const decided = applications.filter((a) => a.status !== 'pending');
  const source = tab === 'decided' ? decided : pending;
  const applicationRows = source
    .filter((a) => (!role || a.profession === role) && matches(query, a.name, a.email, a.membership, a.ref, a.phone))
    .sort((a, b) => (b.decidedAt ?? b.submittedAt).localeCompare(a.decidedAt ?? a.submittedAt));
  const expertRows = experts
    .filter((e) => (!role || e.role === role) && matches(query, e.name, e.id, ...e.specialisations))
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <AdminPage
      title="Professionals"
      sub="Review applications, and manage who is listed on the website."
      actions={
        <a className="btn btn-ghost" href="/for-professionals#apply" target="_blank" rel="noopener">
          Open the application form
        </a>
      }
    >
      <Tabs
        label="Professionals"
        active={tab}
        onSelect={(id) => void navigate(`/admin/professionals/${id}`)}
        tabs={[
          { id: 'applications', label: 'Applications', count: pending.length },
          { id: 'listed', label: 'Listed', count: experts.length },
          { id: 'decided', label: 'Past decisions', count: decided.length },
        ]}
      />
      <div className="toolbar">
        <SearchBox
          label="Search by name, email or membership number"
          value={query}
          onChange={(v) => change({ query: v })}
        />
        <FilterSelect
          label="Profession"
          value={role}
          onChange={(v) => change({ role: v })}
          options={[
            { value: '', label: 'All professions' },
            ...ROLES.map((r) => ({ value: r, label: PROFESSIONS[r].plural })),
          ]}
        />
        <span className="count">
          {tab === 'listed' ? `${expertRows.length} listed` : plural(applicationRows.length, 'application')}
        </span>
      </div>

      {tab === 'listed' ? (
        <ExpertTable experts={expertRows} onOpen={setOpenExpert} />
      ) : !source.length ? (
        tab === 'applications' ? (
          <EmptyState
            title="No applications to review"
            text="When a CA, CS or lawyer applies on the Join page, their application waits here for you to approve or reject."
          />
        ) : (
          <EmptyState title="No decisions yet" text="Approved and rejected applications are kept here." />
        )
      ) : !applicationRows.length ? (
        <EmptyState title="No applications match" text="Try a different search or filter." />
      ) : (
        <ApplicationTable
          applications={applicationRows}
          dateHeading={tab === 'applications' ? 'Applied' : 'Decision'}
          onOpen={setOpenRef}
        />
      )}

      {openRef && (
        <ApplicationDialog
          reference={openRef}
          onClose={() => setOpenRef('')}
          onOpenExpert={(id) => {
            setOpenRef('');
            setOpenExpert(id);
          }}
        />
      )}
      {openExpert && <ExpertDialog id={openExpert} onClose={() => setOpenExpert('')} />}
    </AdminPage>
  );
}

function ExpertTable({ experts, onOpen }: { experts: Expert[]; onOpen: (id: string) => void }) {
  return (
    <Table columns={['Professional', 'Specialisations', 'Next free slot', 'Upcoming', 'Status']} numeric={['Upcoming']}>
      {experts.map((e) => {
        const next = nextSlot(e);
        return (
          <ClickableRow key={e.id} onOpen={() => onOpen(e.id)}>
            <td data-label="Professional">
              <div className="who">
                <Avatar person={e} />
                <div>
                  <b>{e.name}</b>
                  <span>{PROFESSIONS[e.role].label}</span>
                </div>
              </div>
            </td>
            <td data-label="Specialisations">
              <div className="clip">{e.specialisations.join(', ')}</div>
            </td>
            <td data-label="Next free slot" className="nowrap">
              {next ? (
                `${relativeDay(next.date)}, ${formatTime(next.time)}`
              ) : (
                <span className="muted">Fully booked</span>
              )}
            </td>
            <td data-label="Upcoming calls" className="num">
              {bookingsForExpert(e.id).filter((b) => bookingState(b) === 'upcoming').length}
            </td>
            <td data-label="Status">
              <ExpertTag status={e.status} />
            </td>
            <td className="acts">
              <button type="button" className="btn btn-ghost btn-sm">
                Open
              </button>
            </td>
          </ClickableRow>
        );
      })}
    </Table>
  );
}

interface ApplicationTableProps {
  applications: Application[];
  dateHeading: string;
  onOpen: (ref: string) => void;
}
function ApplicationTable({ applications, dateHeading, onOpen }: ApplicationTableProps) {
  return (
    <Table columns={['Applicant', 'Membership', 'Contact', dateHeading]}>
      {applications.map((a) => (
        <ClickableRow key={a.ref} onOpen={() => onOpen(a.ref)}>
          <td data-label="Applicant">
            <div className="who">
              <Avatar person={{ name: a.name, role: a.profession }} />
              <div>
                <b>{a.name}</b>
                <span>{PROFESSIONS[a.profession].label}</span>
              </div>
            </div>
          </td>
          <td data-label="Membership">
            {PROFESSIONS[a.profession].body} {a.membership}
          </td>
          <td data-label="Contact">
            <span className="sub" style={{ color: 'var(--ink)' }}>
              {a.email}
            </span>
            <span className="sub">{a.phone}</span>
          </td>
          <td data-label={dateHeading} className="nowrap">
            {a.status === 'pending' ? (
              timeAgo(a.submittedAt)
            ) : (
              <>
                <DecisionTag status={a.status} />
                <span className="sub">{formatStamp(a.decidedAt)}</span>
              </>
            )}
          </td>
          <td className="acts">
            <button
              type="button"
              className={a.status === 'pending' ? 'btn btn-primary btn-sm' : 'btn btn-ghost btn-sm'}
            >
              {a.status === 'pending' ? 'Review' : 'Open'}
            </button>
          </td>
        </ClickableRow>
      ))}
    </Table>
  );
}
