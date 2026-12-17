// Firefox heißt die Schnittstelle "browser", Chrome "chrome" – so läuft der Code in beiden.
export const api = globalThis.browser ?? globalThis.chrome;
