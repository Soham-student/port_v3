import { activity, site } from '../content.js';
import { useList, useReveal } from '../hooks.js';
import { Status } from './SectionHead.jsx';

function Heatmap({ name, unit, href, days }) {
  const total = days.reduce((sum, d) => sum + d.count, 0);
  const summary = `${total} ${unit} in the last year`;

  return (
    <div className="heatmap reveal">
      <div className="heatmap__head mono">
        <a href={href} target="_blank" rel="noopener noreferrer">
          {name}
        </a>
        <span>{summary}</span>
      </div>
      <div className="heatmap__scroll" tabIndex={0}>
        <div className="heatmap__grid" role="img" aria-label={`${name}: ${summary}`}>
          {days.map((d, i) => (
            <span
              key={d.date}
              data-level={d.level}
              title={`${d.date}: ${d.count} ${unit}`}
              // first day lands on its weekday row (Sunday on top)
              style={i === 0 ? { gridRowStart: new Date(d.date).getUTCDay() + 1 } : undefined}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export default function Activity() {
  const state = useList('/activity');
  useReveal(state.data);
  const { data } = state;

  // Nothing to show (both sources down): drop the section, not the page.
  if (state.error || (data && !data.github && !data.leetcode)) return null;

  return (
    <section className="section" id="activity">
      <div className="container">
        <h2 className="h2 reveal">{activity.title}</h2>
        <Status state={state}>
          {data?.github && (
            <Heatmap name="GitHub" unit="contributions" href={site.github} days={data.github} />
          )}
          {data?.leetcode && (
            <Heatmap name="LeetCode" unit="submissions" href={site.leetcode} days={data.leetcode} />
          )}
        </Status>
      </div>
    </section>
  );
}
