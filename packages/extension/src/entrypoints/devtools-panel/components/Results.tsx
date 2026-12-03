import {
  formatAnnouncement,
  formatTarget,
  SUCCESS_CRITERIA,
  type CheckResult,
  type Impact,
  type Issue,
  type IssueNode,
  type NodeTarget,
  type Outcome,
} from '@a11y-checker/core';
import { Fragment } from 'preact';
import { useState } from 'preact/hooks';
import { engineLabel } from '../../../lib/engines.js';
import { groupIssues } from '../../../lib/group.js';
import type { GroupBy } from '../../../lib/settings.js';
import { Select } from './Select.js';

interface ResultsProps {
  result: CheckResult;
  groupBy: GroupBy;
  canInspect: boolean;
  onHighlight: (target: NodeTarget) => Promise<boolean>;
  onInspect: (target: NodeTarget) => Promise<boolean>;
}

const SECTIONS: readonly { outcome: Outcome; title: string }[] = [
  { outcome: 'violation', title: 'Violations' },
  { outcome: 'incomplete', title: 'Needs review' },
];

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const IMPACTS: readonly Impact[] = ['critical', 'serious', 'moderate', 'minor'];
const ENGINE_LIST = new Intl.ListFormat('en', { type: 'conjunction' });

/** Issues reported by an engine, directly or as a merged duplicate. */
function reportedBy(issue: Issue, engine: string): boolean {
  return (
    issue.engine === engine ||
    issue.nodes.some((node) => node.engines?.includes(engine)) ||
    (issue.relatedRules ?? []).some((rule) => rule.engine === engine)
  );
}

export function Results(props: ResultsProps) {
  const { result } = props;
  const [engineFilter, setEngineFilter] = useState('all');
  const [impactFilter, setImpactFilter] = useState<Impact | null>(null);
  const engines = result.engines.map((e) => e.id);
  const filter = engines.includes(engineFilter) ? engineFilter : 'all';
  const counts = result.summary.violationsByImpact;
  // A filter on an impact with no violations (after a new check) shows everything.
  const impact = impactFilter && counts[impactFilter] > 0 ? impactFilter : null;
  const visible = (issue: Issue) =>
    (filter === 'all' || reportedBy(issue, filter)) && (impact === null || issue.impact === impact);
  return (
    <>
      {engines.length > 1 && (
        <p class="filter">
          <label>
            Show issues from
            <Select
              value={filter}
              onChange={(e) => {
                setEngineFilter(e.currentTarget.value);
              }}
            >
              <option value="all">All engines</option>
              {engines.map((id) => (
                <option key={id} value={id}>
                  {engineLabel(id)}
                </option>
              ))}
            </Select>
          </label>
        </p>
      )}
      <h2 class="visually-hidden">Summary</h2>
      <div class="summary" role="group" aria-label="Show only issues with this impact">
        {IMPACTS.map((level) => (
          <button
            key={level}
            type="button"
            class={`summary-chip impact-${level}`}
            aria-pressed={impact === level}
            disabled={counts[level] === 0}
            onClick={() => {
              setImpactFilter(impact === level ? null : level);
            }}
          >
            <strong>{counts[level]}</strong> {level}
          </button>
        ))}
        {impact && (
          <button
            type="button"
            class="link-button"
            onClick={() => {
              setImpactFilter(null);
            }}
          >
            Show all impacts
          </button>
        )}
      </div>
      {SECTIONS.filter(({ outcome }) => result.config.outcomes.includes(outcome)).map(
        ({ outcome, title }) => {
          const issues = result.issues.filter((i) => i.outcome === outcome && visible(i));
          const id = `section-${outcome}`;
          return (
            <section key={outcome} aria-labelledby={id}>
              <h2 id={id}>
                {title} ({issues.length})
              </h2>
              {issues.length === 0 ? (
                <p>None found.</p>
              ) : (
                groupIssues(issues, props.groupBy).map((group) => (
                  <section key={group.key} class="group" aria-labelledby={`${id}-${group.key}`}>
                    <h3
                      id={`${id}-${group.key}`}
                      class={
                        props.groupBy === 'impact'
                          ? `group-heading impact-${group.key}`
                          : 'group-heading'
                      }
                    >
                      {group.label} ({group.issues.length})
                    </h3>
                    <ul class="issues">
                      {group.issues.map((issue) => (
                        <IssueItem key={issue.id} issue={issue} {...props} />
                      ))}
                    </ul>
                  </section>
                ))
              )}
            </section>
          );
        },
      )}
    </>
  );
}

function IssueItem({ issue, ...props }: ResultsProps & { issue: Issue }) {
  return (
    <li class={issue.impact ? `issue issue-${issue.impact}` : 'issue'}>
      <details>
        <summary>
          <span class="marker" aria-hidden="true" />
          {/* Grouped by impact, the group heading already says it. */}
          {issue.impact && props.groupBy !== 'impact' && (
            <span class={`badge impact-${issue.impact}`}>{issue.impact}</span>
          )}
          <span class="issue-title">{issue.help}</span>
          <span class="count">{plural(issue.nodes.length, 'element', 'elements')}</span>
        </summary>
        <div class="issue-body">
          <p>{issue.description}</p>
          <dl class="meta">
            <dt>Rule</dt>
            <dd>
              <code class="rule-id">{issue.ruleId}</code> ({engineLabel(issue.engine)})
              {issue.helpUrl && (
                <>
                  {' · '}
                  <a href={issue.helpUrl} target="_blank" rel="noreferrer">
                    Learn more<span class="visually-hidden"> about {issue.ruleId}</span>
                  </a>
                </>
              )}
            </dd>
            <dt>WCAG</dt>
            <dd>
              {issue.wcag.length
                ? issue.wcag
                    .map((sc) => {
                      const info = SUCCESS_CRITERIA.get(sc);
                      return info ? `${sc} ${info.title} (${info.level})` : sc;
                    })
                    .join(', ')
                : 'Best practice'}
            </dd>
            {issue.relatedRules && issue.relatedRules.length > 0 && (
              <>
                <dt>Also reported by</dt>
                <dd>
                  {issue.relatedRules.map((rule, index) => (
                    <Fragment key={`${rule.engine}/${rule.ruleId}`}>
                      {index > 0 && ', '}
                      {rule.helpUrl ? (
                        <a href={rule.helpUrl} target="_blank" rel="noreferrer">
                          {rule.ruleId}
                        </a>
                      ) : (
                        <code>{rule.ruleId}</code>
                      )}{' '}
                      ({engineLabel(rule.engine)})
                    </Fragment>
                  ))}
                </dd>
              </>
            )}
            {issue.actRuleIds.length > 0 && (
              <>
                <dt>ACT rules</dt>
                <dd>
                  {issue.actRuleIds.map((id, index) => (
                    <Fragment key={id}>
                      {index > 0 && ', '}
                      <a
                        href={`https://www.w3.org/WAI/standards-guidelines/act/rules/${encodeURIComponent(id)}/`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {id}
                      </a>
                    </Fragment>
                  ))}
                </dd>
              </>
            )}
          </dl>
          <ol class="nodes">
            {issue.nodes.map((node, index) => (
              <NodeItem key={index} node={node} {...props} />
            ))}
          </ol>
        </div>
      </details>
    </li>
  );
}

function NodeItem({
  node,
  canInspect,
  onHighlight,
  onInspect,
}: Omit<ResultsProps, 'result' | 'groupBy'> & { node: IssueNode }) {
  const [notFound, setNotFound] = useState(false);
  const selector = formatTarget(node.target);
  const act = (fn: (target: NodeTarget) => Promise<boolean>) => () => {
    void fn(node.target).then((found) => {
      setNotFound(!found);
    });
  };

  return (
    <li class="node">
      {/* The actions come first, so they are in the same place for every element. */}
      <div class="node-head">
        <div class="node-actions">
          <button type="button" class="node-action" onClick={act(onHighlight)}>
            Highlight<span class="visually-hidden"> {selector}</span>
          </button>
          {canInspect && (
            <button type="button" class="node-action" onClick={act(onInspect)}>
              Inspect<span class="visually-hidden"> {selector}</span>
            </button>
          )}
        </div>
        <span class="node-label" aria-hidden="true">
          Element
        </span>
        <p class="node-target">
          <code>{selector}</code>
          {node.engines && node.engines.length > 1 && (
            <span class="engines">
              {' '}
              (reported by {ENGINE_LIST.format(node.engines.map(engineLabel))})
            </span>
          )}
        </p>
      </div>
      {notFound && (
        <p role="status" class="not-found">
          Element not found. The page may have changed.
        </p>
      )}
      <pre>
        <code>{node.html}</code>
      </pre>
      {node.screenReader && <p class="speech">{formatAnnouncement(node.screenReader)}</p>}
      {node.message && <p class="message">{node.message}</p>}
    </li>
  );
}
