// The page builder used by every .jsx file (set in vite.config.js).
// It is React's own builder, with the text passed through the translator first.
import { Fragment, jsx as build, jsxs as buildMany } from 'react/jsx-runtime';
import { localize } from '../i18n.js';

export { Fragment };
export const jsx = (type, props, key) => build(type, localize(type, props), key);
export const jsxs = (type, props, key) => buildMany(type, localize(type, props), key);
