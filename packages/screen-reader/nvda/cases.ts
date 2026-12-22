// Elements whose NVDA speech is compared with announceNvda(), or with readNvda(). Each case is rendered
// alone between two paragraphs, and NVDA reads from the first to the last.
export interface SpeechCase {
  id: string;
  html: string;
  /** The element whose announcement is predicted. */
  selector: string;
  /**
   * How NVDA reads the case: `line` (default) reads line by line (down arrow) from the
   * start marker to the end marker; `focus` presses Tab from the start marker (to the
   * element, or to `focus`) and records what NVDA announces, as a user tabbing. Form fields
   * use `focus`: arrowing onto them switches NVDA to focus mode, where the arrows stop
   * reading.
   */
  move?: 'line' | 'focus';
  /** With `move: 'focus'`: the element to focus, when it is not `selector`. */
  focus?: string;
  /** Predict with readNvda(): everything NVDA says from entering `selector` to leaving it. */
  reading?: boolean;
}

export const CASES: readonly SpeechCase[] = [
  // Moved to the start (2026-12-01): they were never read in later positions, to see
  // whether that depends on their position or on their content.
  { id: 'heading', html: '<h2 id="t">Prices</h2>', selector: '#t' },
  { id: 'list', html: '<ul id="t"><li>Tea</li><li>Coffee</li></ul>', selector: '#t' },
  { id: 'link', html: '<a id="t" href="#x">Home</a>', selector: '#t' },
  { id: 'button', html: '<button id="t">Send</button>', selector: '#t' },
  {
    id: 'button-no-name',
    html: '<button id="t"><svg aria-hidden="true" width="10" height="10"></svg></button>',
    selector: '#t',
  },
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
    move: 'focus',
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
  // Second set (2026-12-01).
  {
    id: 'heading-aria-level-3',
    html: '<div id="t" role="heading" aria-level="3">Details</div>',
    selector: '#t',
  },
  {
    id: 'radio',
    html: '<fieldset><legend>Size</legend><label><input id="t" type="radio" name="s" checked> Small</label> <label><input type="radio" name="s"> Large</label></fieldset>',
    selector: '#t',
    move: 'focus',
  },
  {
    id: 'checkbox-mixed',
    html: '<div id="t" role="checkbox" aria-checked="mixed" tabindex="0">All</div>',
    selector: '#t',
  },
  {
    id: 'switch',
    html: '<button id="t" role="switch" aria-checked="true">Wi-Fi</button>',
    selector: '#t',
  },
  {
    id: 'button-expanded',
    html: '<button id="t" aria-expanded="true" aria-controls="p">Filters</button><div id="p">Panel</div>',
    selector: '#t',
  },
  {
    id: 'button-description',
    html: '<button id="t" aria-describedby="d">Delete</button> <span id="d">Cannot be undone</span>',
    selector: '#t',
  },
  {
    id: 'link-current',
    html: '<a id="t" href="#x" aria-current="page">Home</a>',
    selector: '#t',
  },
  {
    id: 'link-image-no-alt',
    html: '<a id="t" href="#x"><img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" alt=""></a>',
    selector: '#t',
  },
  {
    id: 'image-no-alt',
    html: '<img id="t" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=">',
    selector: '#t',
  },
  {
    id: 'svg-img',
    html: '<svg id="t" role="img" width="10" height="10"><title>Chart</title></svg>',
    selector: '#t',
  },
  {
    id: 'figure',
    html: '<figure id="t"><img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" alt="Chart"><figcaption>Sales 2025</figcaption></figure>',
    selector: '#t',
  },
  {
    id: 'tabs',
    html: '<div role="tablist" aria-label="Sections"><button id="t" role="tab" aria-selected="true">Overview</button><button role="tab" aria-selected="false">Specs</button></div>',
    selector: '#t',
    move: 'focus',
  },
  {
    id: 'details',
    html: '<details><summary id="t">More info</summary><p>Hidden text</p></details>',
    selector: '#t',
  },
  {
    id: 'dialog',
    html: '<div id="t" role="dialog" aria-label="Settings"><p>Body</p></div>',
    selector: '#t',
  },
  { id: 'alert', html: '<div id="t" role="alert">Saved</div>', selector: '#t' },
  {
    id: 'progressbar',
    html: '<div id="t" role="progressbar" aria-label="Upload" aria-valuenow="40" aria-valuemin="0" aria-valuemax="100"></div>',
    selector: '#t',
  },
  {
    id: 'search-landmark',
    html: '<form id="t" role="search" aria-label="Site"><input aria-label="Query"></form>',
    selector: '#t',
    // The landmark is announced when the focus enters it.
    move: 'focus',
    focus: '#t input',
  },
  { id: 'main-landmark', html: '<main id="t"><p>Content</p></main>', selector: '#t' },
  { id: 'separator', html: '<p>Above</p><hr id="t"><p>Below</p>', selector: '#t' },
  {
    id: 'textarea',
    html: '<label>Notes <textarea id="t"></textarea></label>',
    selector: '#t',
    move: 'focus',
  },
  {
    id: 'readonly',
    html: '<label>Code <input id="t" readonly value="X1"></label>',
    selector: '#t',
    move: 'focus',
  },
  {
    id: 'slider',
    html: '<label>Volume <input id="t" type="range" value="30"></label>',
    selector: '#t',
    move: 'focus',
  },
  {
    id: 'select',
    html: '<label>Country <select id="t"><option>Spain</option><option>France</option></select></label>',
    selector: '#t',
    move: 'focus',
  },
  // Whole passages, for readNvda() (2026-12-22).
  {
    id: 'reading-numbered-list',
    html: '<div id="t"><ol start="3"><li>Boil</li><li>Pour</li></ol><ul style="list-style: none"><li>Plain</li></ul><p>After the lists</p></div>',
    selector: '#t',
    reading: true,
  },
  {
    id: 'reading-list',
    html: '<div id="t"><ul><li>Tea</li><li><a href="#x">Coffee</a></li></ul><p>After the list</p></div>',
    selector: '#t',
    reading: true,
  },
  {
    id: 'reading-heading-link',
    html: '<div id="t"><h2><a href="#x">Offers</a></h2><p>Ten <strong>new</strong> teas</p></div>',
    selector: '#t',
    reading: true,
  },
  {
    id: 'reading-table',
    html: '<div id="t"><table><tr><th>Drink</th><th>Price</th></tr><tr><td>Tea</td><td>2 euros</td></tr></table><p>After the table</p></div>',
    selector: '#t',
    reading: true,
  },
  {
    id: 'reading-containers',
    html: '<div id="t"><blockquote><p>To be or not to be</p></blockquote><section aria-label="News"><p>Nothing new</p></section><p>After the news</p></div>',
    selector: '#t',
    reading: true,
  },
];
