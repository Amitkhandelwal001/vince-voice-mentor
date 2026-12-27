/**
 * The editor's loader puts a function `define` on the page, with a mark that says "AMD". A
 * library inside LiveKit looks for that mark when it starts, and then breaks. The editor
 * itself doesn't need it. This must run right before LiveKit's code.
 */
const { define } = globalThis as { define?: { amd?: unknown } };
if (define?.amd) define.amd = undefined;

export {};
