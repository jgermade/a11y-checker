import type { NativeRule } from '../rule.js';
import { ariaHiddenFocus, roleValid } from './aria.js';
import { ariaAllowedAttr, ariaRequiredAttr, ariaValidAttrValue } from './aria-attributes.js';
import { autocompleteValid, headingName } from './content.js';
import { colorContrast, colorContrastEnhanced } from './contrast.js';
import { frameFocusableContent } from './frames.js';
import { labelInName } from './label-in-name.js';
import { metaRefresh, metaRefreshNoException, metaViewport } from './meta.js';
import {
  buttonName,
  formFieldName,
  iframeName,
  imageName,
  linkName,
  menuitemName,
  objectAlt,
  svgImgName,
} from './names.js';
import {
  ariaRequiredChildren,
  ariaRequiredParent,
  nestedInteractive,
  presentationRoleConflict,
} from './structure.js';
import { tdHeadersAttr, thHasDataCells } from './tables.js';
import { documentTitle, elementLangValid, htmlHasLang, htmlLangValid } from './page.js';

export {
  ariaAllowedAttr,
  ariaRequiredChildren,
  ariaRequiredParent,
  frameFocusableContent,
  menuitemName,
  nestedInteractive,
  objectAlt,
  presentationRoleConflict,
  svgImgName,
  thHasDataCells,
  ariaHiddenFocus,
  ariaRequiredAttr,
  ariaValidAttrValue,
  autocompleteValid,
  buttonName,
  colorContrast,
  colorContrastEnhanced,
  documentTitle,
  elementLangValid,
  formFieldName,
  headingName,
  htmlHasLang,
  htmlLangValid,
  iframeName,
  imageName,
  labelInName,
  linkName,
  metaRefresh,
  metaRefreshNoException,
  metaViewport,
  roleValid,
  tdHeadersAttr,
};

/** Every rule of the engine, in the order they run. */
export const RULES: readonly NativeRule[] = [
  imageName,
  buttonName,
  linkName,
  formFieldName,
  iframeName,
  htmlHasLang,
  htmlLangValid,
  elementLangValid,
  documentTitle,
  ariaHiddenFocus,
  roleValid,
  ariaRequiredAttr,
  ariaAllowedAttr,
  ariaValidAttrValue,
  labelInName,
  headingName,
  autocompleteValid,
  metaViewport,
  metaRefresh,
  metaRefreshNoException,
  tdHeadersAttr,
  colorContrast,
  colorContrastEnhanced,
  ariaRequiredParent,
  ariaRequiredChildren,
  menuitemName,
  svgImgName,
  objectAlt,
  presentationRoleConflict,
  nestedInteractive,
  thHasDataCells,
  frameFocusableContent,
];
