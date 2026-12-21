/** "iPhone · Safari" a partir del User-Agent. Es orientativo: el navegador puede mentir. */
export function describeDevice(ua = '') {
  if (!ua) return '';
  const find = (pairs) => pairs.find(([pattern]) => pattern.test(ua))?.[1];
  const system = find([[/iPhone/, 'iPhone'], [/iPad/, 'iPad'], [/Android/, 'Android'], [/Windows/, 'Windows'],
    [/Macintosh/, 'Mac'], [/Linux/, 'Linux']]);
  const browser = find([[/WhatsApp/, 'WhatsApp'], [/Edg/, 'Edge'], [/OPR\//, 'Opera'], [/Firefox|FxiOS/, 'Firefox'],
    [/Chrome|CriOS/, 'Chrome'], [/Safari/, 'Safari']]);
  return [system, browser].filter(Boolean).join(' · ') || 'Otro';
}
