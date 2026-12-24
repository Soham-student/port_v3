import { experienceCopy } from '../content.js';
import { useList, useReveal } from '../hooks.js';
import { Status } from './SectionHead.jsx';

/** Entries with the same organisation become one card, in the order they first appear. */
function byOrg(entries) {
  const groups = new Map();
  for (const e of entries) groups.set(e.org, [...(groups.get(e.org) ?? []), e]);
  return [...groups.values()];
}

function Job({ roles }) {
  const [first] = roles;
  const single = roles.length === 1;
  const periods = [...new Set(roles.map((r) => r.period))];

  return (
    <article className="job reveal">
      <p className="mono job__period">{periods.length === 1 ? periods[0] : ''}</p>
      <div className="job__body">
        <h3>{single ? first.title : first.org}</h3>
        <p className="mono job__org">{single ? first.org : `${roles.length} roles`}</p>
        {single ? (
          <p>{first.description}</p>
        ) : (
          <ol className="roles">
            {roles.map((r) => (
              <li key={r._id}>
                <h4>{r.title}</h4>
                {periods.length > 1 && <span className="mono">{r.period}</span>}
                <p>{r.description}</p>
              </li>
            ))}
          </ol>
        )}
      </div>
    </article>
  );
}

export default function Experience() {
  const state = useList('/experience');
  useReveal(state.data);

  return (
    <section className="section" id="experience">
      <div className="container">
        <h2 className="h2 reveal">{experienceCopy.title}</h2>

        <div className="timeline">
          <Status state={state}>
            {byOrg(state.data ?? []).map((roles) => (
              <Job roles={roles} key={roles[0]._id} />
            ))}
          </Status>
        </div>
      </div>
    </section>
  );
}
