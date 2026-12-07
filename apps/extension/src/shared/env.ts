export const isFirefox =
  typeof navigator !== 'undefined' && navigator?.userAgent.includes('Firefox');
