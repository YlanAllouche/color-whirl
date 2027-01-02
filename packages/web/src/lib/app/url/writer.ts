// Optional host integration. Standalone consumers can still use native history.
export const urlWriterKey = Symbol('urlWriter');
export type UrlWriter = (url: URL, mode: 'push' | 'replace') => void;
