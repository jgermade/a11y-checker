// Elements whose NVDA speech is compared with announceNvda(). Each case is rendered
// alone between two paragraphs, and NVDA reads from the first to the last.
export interface SpeechCase {
  id: string;
  html: string;
  /** The element whose announcement is predicted. */
  selector: string;
  /**
   * How NVDA reads the case: `line` reads line by line (down arrow) up to the end
   * marker; `single` reads one line only, for form fields, where more arrow keys
   * would change the field's value once NVDA switches to focus mode.
   */
  move?: 'line' | 'single';
}

export const CASES: readonly SpeechCase[] = [
  { id: 'link', html: '<a id="t" href="#x">Home</a>', selector: '#t' },
  { id: 'button', html: '<button id="t">Send</button>', selector: '#t' },
  {
    id: 'button-no-name',
    html: '<button id="t"><svg aria-hidden="true" width="10" height="10"></svg></button>',
    selector: '#t',
  },
  { id: 'heading', html: '<h2 id="t">Prices</h2>', selector: '#t' },
  {
    id: 'image',
    html: '<img id="t" alt="Company logo" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=">',
    selector: '#t',
  },
  {
    id: 'checkbox',
    html: '<label><input id="t" type="checkbox"> I agree</label>',
    selector: '#t',
  },
  {
    id: 'textbox-required',
    html: '<label for="t">Email</label> <input id="t" type="email" required>',
    selector: '#t',
    move: 'single',
  },
  {
    id: 'toggle-button',
    html: '<button id="t" aria-pressed="true">Bold</button>',
    selector: '#t',
  },
  {
    id: 'menu-button',
    html: '<button id="t" aria-haspopup="menu" aria-expanded="false">Options</button>',
    selector: '#t',
  },
  {
    id: 'navigation',
    html: '<nav id="t" aria-label="Main menu"><a href="#x">Home</a></nav>',
    selector: '#t',
  },
  { id: 'list', html: '<ul id="t"><li>Tea</li><li>Coffee</li></ul>', selector: '#t' },
  {
    id: 'table',
    html: '<table id="t"><tr><th>Name</th><th>Price</th></tr><tr><td>Tea</td><td>2</td></tr></table>',
    selector: '#t',
  },
  {
    id: 'disabled-button',
    html: '<button id="t" disabled>Pay</button>',
    selector: '#t',
  },
  {
    id: 'select',
    html: '<label>Country <select id="t"><option>Spain</option><option>France</option></select></label>',
    selector: '#t',
    move: 'single',
  },
];
