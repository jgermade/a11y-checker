import { createElement, type ComponentChildren, type SelectHTMLAttributes } from 'preact';

/**
 * A `<select>` that browsers with customizable select (`appearance: base-select`)
 * render with the panel's own styles: the button shows the chosen option through
 * `<selectedcontent>`, and the picker is styled in style.css. Other browsers (Firefox
 * today) ignore the button and show a native select with the same options and value.
 */
export function Select({
  children,
  ...props
}: Omit<SelectHTMLAttributes, 'class' | 'children' | 'role' | 'multiple' | 'size'> & {
  children: ComponentChildren;
}) {
  return (
    <select {...props} class="select">
      <button type="button" class="select-button">
        {/* Not in Preact's JSX types yet, hence createElement. */}
        {createElement('selectedcontent', null)}
      </button>
      {children}
    </select>
  );
}
