import { useEffect, useState } from 'react';
import {
  DEFAULT_USER_CUSTOMIZATION, USER_CUSTOMIZATION_EVENT, loadUserCustomization, readCachedUserCustomization,
  type UserCustomization,
} from '../lib/userCustomization';

const fetched = new Set<string>();

/** Signed-in account's private profile-card details, cached for instant paint. */
export function useUserCustomization(uid: string | null | undefined, canFetch = true): UserCustomization {
  const id = uid || '';
  const [value, setValue] = useState<UserCustomization>(() => id ? readCachedUserCustomization(id) : { ...DEFAULT_USER_CUSTOMIZATION });

  useEffect(() => {
    const sync = (event?: Event) => {
      const changedUid = (event as CustomEvent<{ uid?: string }> | undefined)?.detail?.uid;
      if (!changedUid || changedUid === id) setValue(id ? readCachedUserCustomization(id) : { ...DEFAULT_USER_CUSTOMIZATION });
    };
    sync();
    window.addEventListener(USER_CUSTOMIZATION_EVENT, sync);
    window.addEventListener('storage', sync);
    if (id && canFetch && !fetched.has(id)) {
      fetched.add(id);
      loadUserCustomization(id).catch(() => { fetched.delete(id); });
    }
    return () => {
      window.removeEventListener(USER_CUSTOMIZATION_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, [id, canFetch]);

  return value;
}
