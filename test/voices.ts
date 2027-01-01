/**
 * A browser text-to-speech voice for tests: on this computer unless
 * `localService` is false (an online voice).
 */
export const voice = (name: string, lang = 'en-AU', localService = true) => ({ name, lang, voiceURI: name, localService, default: false })
