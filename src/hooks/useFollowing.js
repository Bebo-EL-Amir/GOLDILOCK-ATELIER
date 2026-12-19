import { useEffect, useState } from 'react';
import { getFollowing, normalizeEmail, subscribeToSocialUpdates } from '../services/socialApi';

/** Emails the signed-in user follows, kept in sync across tabs and logins. */
export default function useFollowing(userEmail) {
  const viewer = normalizeEmail(userEmail);
  const [state, setState] = useState(() => ({ viewer, emails: getFollowing(viewer) }));

  if (state.viewer !== viewer) {
    setState({ viewer, emails: getFollowing(viewer) });
  }

  useEffect(() => {
    return subscribeToSocialUpdates((payload) => {
      if (payload?.type !== 'FOLLOW_CHANGE') return;
      if (normalizeEmail(payload.followerEmail) === viewer) {
        setState({ viewer, emails: getFollowing(viewer) });
      }
    });
  }, [viewer]);

  return state.emails;
}
