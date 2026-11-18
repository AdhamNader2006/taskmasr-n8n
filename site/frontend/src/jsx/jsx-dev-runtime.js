// The same as jsx-runtime.js, for "npm run dev".
import { Fragment, jsxDEV as build } from 'react/jsx-dev-runtime';
import { localize } from '../i18n.js';

export { Fragment };
export const jsxDEV = (type, props, ...rest) => build(type, localize(type, props), ...rest);
