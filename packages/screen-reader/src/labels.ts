// NVDA's wording, per language. The English labels are NVDA's own; the Spanish ones
// come from NVDA's official Spanish translation (source/locale/es/LC_MESSAGES/nvda.po
// in nvaccess/nvda), except where marked "not in the catalog".
import type { NvdaLanguage } from '@a11y-checker/core';

export interface Labels {
  /** Role labels. Landmark roles are composed with `landmark()`. */
  roles: Record<string, string>;
  /** Landmark role names, as composed by `landmark()`. */
  landmarks: Record<string, string>;
  landmark(name: string): string;
  heading(level: number): string;
  list(items: number): string;
  table(rows: number, columns: number): string;
  /** The row and the column of a table cell. */
  row(number: number): string;
  column(number: number): string;
  /** Leaving a list, a table and other containers. */
  outOf(role: string): string;
  /** Markers of unordered lists, by `list-style-type` (NVDA's names for •, ◦ and ▪). */
  bullets: Record<string, string>;
  toggleButton: string;
  menuButton: string;
  states: {
    pressed: string;
    notPressed: string;
    halfPressed: string;
    checked: string;
    notChecked: string;
    halfChecked: string;
    expanded: string;
    collapsed: string;
    /** Switches (checked against real NVDA: "switch, on"). */
    on: string;
    off: string;
    subMenu: string;
    opensDialog: string;
    selected: string;
    multiLine: string;
    unavailable: string;
    readOnly: string;
    required: string;
    invalidEntry: string;
  };
  /** aria-current values. */
  current: Record<string, string>;
}

const plural = (count: number, one: string, many: string) => (count === 1 ? one : many);

const EN: Labels = {
  roles: {
    // Browse mode reads an alert's text without its role (checked against real NVDA).
    alert: '',
    alertdialog: 'alert dialog',
    application: 'application',
    article: 'article',
    blockquote: 'block quote',
    button: 'button',
    checkbox: 'check box',
    columnheader: 'column header',
    combobox: 'combo box',
    definition: 'definition',
    dialog: 'dialog',
    document: 'document',
    feed: 'feed',
    figure: 'figure',
    frame: 'frame',
    grid: 'table',
    group: 'grouping',
    img: 'graphic',
    image: 'graphic',
    link: 'link',
    listbox: 'list',
    log: 'log',
    marquee: 'marquee',
    math: 'math',
    menu: 'menu',
    menubar: 'menu bar',
    menuitem: 'menu item',
    menuitemcheckbox: 'check menu item',
    menuitemradio: 'radio menu item',
    meter: 'meter',
    note: 'note',
    option: 'option',
    progressbar: 'progress bar',
    radio: 'radio button',
    radiogroup: 'grouping',
    region: 'region',
    row: 'row',
    rowheader: 'row header',
    searchbox: 'edit',
    separator: 'separator',
    slider: 'slider',
    spinbutton: 'spin button',
    status: 'status bar',
    switch: 'switch',
    tab: 'tab',
    tablist: 'tab control',
    tabpanel: 'property page',
    term: 'term',
    textbox: 'edit',
    timer: 'timer',
    toolbar: 'tool bar',
    tooltip: 'tool tip',
    tree: 'tree view',
    treegrid: 'tree view',
    treeitem: 'tree view item',
  },
  landmarks: {
    banner: 'banner',
    complementary: 'complementary',
    contentinfo: 'content info',
    form: 'form',
    main: 'main',
    navigation: 'navigation',
    search: 'search',
  },
  landmark: (name) => `${name} landmark`,
  heading: (level) => `heading, level ${level}`,
  list: (items) => `list with ${items} ${plural(items, 'item', 'items')}`,
  table: (rows, columns) =>
    `table with ${rows} ${plural(rows, 'row', 'rows')} and ${columns} ${plural(columns, 'column', 'columns')}`,
  row: (number) => `row ${number}`,
  column: (number) => `column ${number}`,
  outOf: (role) => `out of ${role}`,
  bullets: { disc: 'bullet', circle: 'white bullet', square: 'black square' },
  toggleButton: 'toggle button',
  menuButton: 'menu button',
  states: {
    pressed: 'pressed',
    notPressed: 'not pressed',
    halfPressed: 'half pressed',
    checked: 'checked',
    notChecked: 'not checked',
    halfChecked: 'half checked',
    expanded: 'expanded',
    collapsed: 'collapsed',
    on: 'on',
    off: 'off',
    subMenu: 'submenu',
    opensDialog: 'opens dialog',
    selected: 'selected',
    multiLine: 'multi line',
    unavailable: 'unavailable',
    readOnly: 'read only',
    required: 'required',
    invalidEntry: 'invalid entry',
  },
  current: {
    page: 'current page',
    step: 'current step',
    location: 'current location',
    date: 'current date',
    time: 'current time',
    true: 'current',
  },
};

const ES: Labels = {
  roles: {
    alert: '',
    alertdialog: 'diálogo', // Not in the catalog: NVDA reports alert dialogs as dialogs.
    application: 'aplicación',
    article: 'artículo',
    blockquote: 'cita',
    button: 'botón',
    checkbox: 'casilla de verificación',
    columnheader: 'cabecera de columna',
    combobox: 'cuadro combinado',
    definition: 'definición',
    dialog: 'diálogo',
    document: 'documento',
    feed: 'fuente', // Not in the catalog.
    figure: 'figura',
    frame: 'marco',
    grid: 'tabla',
    group: 'agrupación',
    img: 'gráfico',
    image: 'gráfico',
    link: 'enlace',
    listbox: 'lista',
    log: 'registro',
    marquee: 'marquesina', // Not in the catalog.
    math: 'matemáticas',
    menu: 'menú',
    menubar: 'barra de menú',
    menuitem: 'elemento de menú',
    menuitemcheckbox: 'elemento de menú marcable',
    menuitemradio: 'opción de elemento de menú',
    meter: 'medidor', // Not in the catalog.
    note: 'nota',
    option: 'opción', // Not in the catalog.
    progressbar: 'barra de progreso',
    radio: 'botón de opción',
    radiogroup: 'agrupación',
    region: 'región',
    row: 'fila',
    rowheader: 'cabecera de fila',
    searchbox: 'edición',
    separator: 'separador',
    slider: 'deslizador',
    spinbutton: 'botón Giratorio',
    status: 'barra de estado',
    switch: 'conmutador',
    tab: 'pestaña',
    tablist: 'lista de pestañas',
    tabpanel: 'página de propiedades',
    term: 'term',
    textbox: 'edición',
    timer: 'temporizador', // Not in the catalog.
    toolbar: 'barra de herramientas',
    tooltip: 'consejo',
    tree: 'árbol',
    treegrid: 'árbol',
    treeitem: 'elemento de árbol',
  },
  landmarks: {
    banner: 'título',
    complementary: 'complementario',
    contentinfo: 'información de contenido',
    form: 'formulario',
    main: 'principal',
    navigation: 'navegación',
    search: 'búsqueda',
  },
  // NVDA says the landmark name followed by its word for "landmark" ("región").
  landmark: (name) => `${name} región`,
  heading: (level) => `encabezado, nivel ${level}`,
  list: (items) => `lista con ${items} ${plural(items, 'elemento', 'elementos')}`,
  table: (rows, columns) =>
    `tabla con ${rows} ${plural(rows, 'fila', 'filas')} y ${columns} ${plural(columns, 'columna', 'columnas')}`,
  row: (number) => `fila ${number}`,
  column: (number) => `columna ${number}`,
  outOf: (role) => `fuera de ${role}`,
  bullets: { disc: 'viñeta', circle: 'viñeta blanca', square: 'cuadrado negro' },
  toggleButton: 'botón conmutador',
  menuButton: 'botón de menú',
  states: {
    pressed: 'pulsado',
    notPressed: 'sin pulsar',
    halfPressed: 'semi pulsado',
    checked: 'marcado',
    notChecked: 'sin marcar',
    halfChecked: 'semimarcado',
    expanded: 'expandido',
    collapsed: 'contraído',
    on: 'activado',
    off: 'desactivado',
    subMenu: 'submenú',
    opensDialog: 'abre diálogo',
    selected: 'seleccionado',
    multiLine: 'multilínea',
    unavailable: 'no disponible',
    readOnly: 'sólo lectura',
    required: 'requerido',
    invalidEntry: 'entrada inválida',
  },
  current: {
    page: 'página actual',
    step: 'paso actual',
    location: 'ubicación actual',
    date: 'fecha actual',
    time: 'hora actual',
    true: 'actual',
  },
};

export const LABELS: Readonly<Record<NvdaLanguage, Labels>> = { en: EN, es: ES };
