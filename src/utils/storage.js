/**
 * Guardado de credenciales del navegador.
 * - Token del invitado: sessionStorage (docs/api.md §1). Vive mientras la pestaña esté abierta.
 * - Key de pantalla: localStorage, para que la TV la recuerde al reiniciar el navegador.
 */
const GUEST_TOKEN = 'beyond.guestToken';
const screenKeyName = (code) => `beyond.screenKey.${code}`;

function safe(storage, fn) {
  try {
    return fn(window[storage]);
  } catch {
    return null; // Modo privado o almacenamiento bloqueado
  }
}

export const getGuestToken = () => safe('sessionStorage', (s) => s.getItem(GUEST_TOKEN));
export const setGuestToken = (token) => safe('sessionStorage', (s) => s.setItem(GUEST_TOKEN, token));
export const clearGuestToken = () => safe('sessionStorage', (s) => s.removeItem(GUEST_TOKEN));

export const getScreenKey = (code) => safe('localStorage', (s) => s.getItem(screenKeyName(code)));
export const setScreenKey = (code, key) => safe('localStorage', (s) => s.setItem(screenKeyName(code), key));
export const clearScreenKey = (code) => safe('localStorage', (s) => s.removeItem(screenKeyName(code)));
