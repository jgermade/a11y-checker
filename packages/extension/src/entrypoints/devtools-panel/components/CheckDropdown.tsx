import type { ComponentChildren } from 'preact';
import { useRef } from 'preact/hooks';
import { useDismiss } from './useDismiss.js';

export interface DropdownOption {
  value: string;
  label: ComponentChildren;
  /** Nesting level, for indentation (frames). */
  depth?: number;
  title?: string;
}

interface CheckDropdownProps {
  /** Unique prefix for the element IDs. */
  id: string;
  /** Visible label, before the button. */
  label: string;
  /** Accessible name of the list of checkboxes. */
  listLabel: string;
  options: DropdownOption[];
  selected: readonly string[];
  onChange: (selected: string[]) => void;
  /** What the closed button says. */
  summary: string;
  /** Style the summary as a problem (e.g. nothing selected). */
  summaryWarning?: boolean;
  /** At least one option stays checked: the last checked one is disabled. */
  required?: boolean;
  /** Shown when `required` keeps the last option checked. */
  requiredHint?: string;
  /** Extra controls at the top of the panel (e.g. "Select all"). */
  actions?: ComponentChildren;
}

const checkedOf = (event: Event) => (event.currentTarget as HTMLInputElement).checked;

/**
 * A multiple choice in one line: a button with the current choice that opens a panel of
 * checkboxes. Built on `<details>`, so it works in every browser; it closes on a click
 * outside it and with Escape. (A customizable `<select multiple>` with
 * `<selectedcontent>` would do this natively, but browsers do not render multiple
 * customizable selects as dropdowns yet.)
 */
export function CheckDropdown(props: CheckDropdownProps) {
  const dropdown = useRef<HTMLDetailsElement>(null);

  useDismiss(dropdown);

  const { id, options, selected } = props;
  const lastChecked = props.required === true && selected.length === 1;
  const toggle = (value: string, on: boolean) => {
    props.onChange(
      options.map((o) => o.value).filter((v) => (v === value ? on : selected.includes(v))),
    );
  };

  return (
    <div class="check-dropdown">
      <span class="check-dropdown-label" id={`${id}-label`}>
        {props.label}
      </span>
      <details class="dropdown" ref={dropdown}>
        <summary aria-labelledby={`${id}-label ${id}-value`}>
          <span
            id={`${id}-value`}
            class={props.summaryWarning ? 'dropdown-value empty' : 'dropdown-value'}
          >
            {props.summary}
          </span>
        </summary>
        <fieldset class="dropdown-panel">
          <legend class="visually-hidden">{props.listLabel}</legend>
          {props.actions}
          {options.map((option) => {
            const checked = selected.includes(option.value);
            const locked = checked && lastChecked;
            return (
              <label
                key={option.value}
                class="dropdown-option"
                style={{ paddingInlineStart: `${0.5 + (option.depth ?? 0) * 1.25}rem` }}
                title={option.title}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={locked}
                  aria-describedby={locked && props.requiredHint ? `${id}-hint` : undefined}
                  onChange={(event) => {
                    toggle(option.value, checkedOf(event));
                  }}
                />
                <span>{option.label}</span>
              </label>
            );
          })}
          {lastChecked && props.requiredHint && (
            <p id={`${id}-hint`} class="dropdown-hint">
              {props.requiredHint}
            </p>
          )}
        </fieldset>
      </details>
    </div>
  );
}
