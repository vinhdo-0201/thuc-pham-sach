export const mobile=!!globalThis.matchMedia?.('(pointer: coarse)')?.matches||
  /iPhone|iPad|iPod/.test(globalThis.navigator?.userAgent||'')||
  (globalThis.navigator?.platform==='MacIntel'&&navigator.maxTouchPoints>1);
