import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import { LoadingState } from '../../../components/ui';
import { setGuestToken } from '../../../utils/storage';

/**
 * Entrada desde el enlace de WhatsApp (/welcome/:token, /assessment/:token, …).
 * Guarda el token en sessionStorage y lo quita de la barra de direcciones para que no quede en el
 * historial ni en capturas de pantalla; después lleva a la sección correspondiente.
 */
const TARGETS = {
  welcome: '/b27',
  assessment: '/b27/pulse',
  results: '/b27/pulse',
  feedback: '/b27/participa',
  interest: '/b27/contacto',
  challenge: '/b27',
};

export default function TokenEntry({ entry }) {
  const { token, slug } = useParams();
  const navigate = useNavigate();

  useEffect(() => {
    if (token) setGuestToken(token);
    let target = TARGETS[entry] || '/b27';
    if (entry === 'results' && slug) target = `/b27/pulse/${slug}/resultado`;
    navigate(target, { replace: true });
  }, [entry, token, slug, navigate]);

  return <LoadingState label="Abriendo tu enlace…" minHeight="100dvh" />;
}
