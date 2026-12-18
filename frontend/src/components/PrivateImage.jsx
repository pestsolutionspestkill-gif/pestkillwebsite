import { useEffect, useState } from 'react';
import { API_URL } from '../config';
import { tokenStore } from '../lib/api';

// Loads a private image (one that needs the login token) as a temporary blob link. Each photo
// downloads on its own, only when shown, so a job with many photos no longer arrives in one big answer.
export const usePrivateImage = (path) => {
  const [src, setSrc] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!path) return undefined;
    // Older answers may still carry a data URL; show it as it is.
    if (path.startsWith('data:')) { setSrc(path); return undefined; }
    let url = null;
    let live = true;
    setSrc(null);
    setFailed(false);
    fetch(`${API_URL}${path}`, { headers: { Authorization: `Bearer ${tokenStore.get()}` } })
      .then((res) => { if (!res.ok) throw new Error('photo'); return res.blob(); })
      .then((blob) => { if (!live) return; url = URL.createObjectURL(blob); setSrc(url); })
      .catch(() => { if (live) setFailed(true); });
    return () => { live = false; if (url) URL.revokeObjectURL(url); };
  }, [path]);
  return { src, failed };
};

const PrivateImage = ({ path, alt, ...rest }) => {
  const { src, failed } = usePrivateImage(path);
  if (failed) return <span className="private-img-missing" role="img" aria-label={`${alt} (could not load)`}>!</span>;
  if (!src) return <span className="private-img-loading" role="img" aria-label={`${alt} (loading)`} />;
  return <img src={src} alt={alt} {...rest} />;
};

export default PrivateImage;
