import { useEffect } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';

export function PwaUpdater() {
  const { needRefresh, updateServiceWorker } = useRegisterSW();

  useEffect(() => {
    if (needRefresh[0]) {
      void updateServiceWorker(true);
    }
  }, [needRefresh, updateServiceWorker]);

  return null;
}
