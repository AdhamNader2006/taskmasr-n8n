// English and Arabic. The pages are written in English; ar.js holds the Arabic for each text.
// The page builder (jsx/jsx-runtime.js) passes every piece of page text through localize(),
// so the pages need no changes. Use t() only for text that is joined together in code.
import ar from './ar.js';

const KEY = 'taskmasr_lang';
const ATTRIBUTES = ['placeholder', 'aria-label', 'title', 'alt'];
let lang = 'en';
try {
  if (localStorage.getItem(KEY) === 'ar') lang = 'ar';
} catch {
  // storage is blocked: stay in English
}

function apply() {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
}
apply();

export const getLang = () => lang;

export function setLang(next) {
  lang = next === 'ar' ? 'ar' : 'en';
  try {
    localStorage.setItem(KEY, lang);
  } catch {
    // storage is blocked: the choice lasts until the page is closed
  }
  apply();
}

// The Arabic for a text when the site is in Arabic. Text with no Arabic stays as it is.
export function t(text) {
  if (lang !== 'ar' || typeof text !== 'string') return text;
  const core = text.trim();
  const arabic = core && ar[core];
  return arabic ? text.replace(core, () => arabic) : text;
}

// Translate the text and labels of one page element. What people typed (dir="auto") is left alone.
export function localize(type, props) {
  if (lang !== 'ar' || typeof type !== 'string' || !props) return props;
  const out = { ...props };
  if (props.dir !== 'auto') {
    if (typeof props.children === 'string') out.children = t(props.children);
    else if (Array.isArray(props.children)) out.children = props.children.map(t);
  }
  for (const name of ATTRIBUTES) if (typeof props[name] === 'string') out[name] = t(props[name]);
  return out;
}
