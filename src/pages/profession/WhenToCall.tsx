import { Link } from 'react-router';
import type { ProfessionPageContent } from '@/data/professionPages';

/** Recurring deadlines as a table (CA, CS), or the moments to call (lawyers). */
export function WhenToCall({ content }: { content: ProfessionPageContent['when'] }) {
  const { eyebrow, heading, text, table, moments } = content;
  return (
    <section className="s tight flush-top" id="calendar">
      <div className="wrap split">
        <div className="sticky rv">
          <span className="eyebrow">{eyebrow}</span>
          <h2 style={{ margin: '16px 0 18px' }}>{heading}</h2>
          <p className="lead">{text}</p>
          {table && (
            <Link to="/experts" className="btn btn-ghost" style={{ marginTop: 26 }}>
              Check what applies to me →
            </Link>
          )}
        </div>
        {table && (
          <div className="rv">
            <table className="tbl">
              <thead>
                <tr>
                  {table.head.map((h) => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {table.rows.map((row) => (
                  <tr key={row.name}>
                    <td>
                      <b>{row.name}</b>
                      {row.note && (
                        <>
                          <br />
                          <span className="muted">{row.note}</span>
                        </>
                      )}
                    </td>
                    {row.cells.map((cell, i) => (
                      <td key={i}>{cell}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="note">
              General guide only. Thresholds and dates can change with notifications; confirm with your expert.
            </p>
          </div>
        )}
        {moments && (
          <div className="when rv">
            {moments.map((m, i) => (
              <div key={m.title}>
                <i>0{i + 1}</i>
                <p>
                  <b>{m.title}</b>
                  <span>{m.text}</span>
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
