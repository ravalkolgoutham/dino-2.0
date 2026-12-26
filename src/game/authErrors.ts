export function extractFirebaseErrorCode(err: unknown): string {
  if (err && typeof err === 'object' && 'code' in err && typeof err.code === 'string') {
    return err.code;
  }
  const msg = err instanceof Error ? err.message : String(err);
  const match = msg.match(/\b(auth\/[a-z0-9-]+)\b/i);
  if (match) return match[1].toLowerCase();
  const fsMatch = msg.match(/\b(permission-denied|unavailable|resource-exhausted|unauthenticated|deadline-exceeded|not-found)\b/i);
  if (fsMatch) return fsMatch[1].toLowerCase();
  return '';
}

export function getAuthErrorMessage(err: unknown, hostname?: string): string | null {
  const code = extractFirebaseErrorCode(err);

  switch (code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
    case 'auth/user-cancelled':
      return null;

    case 'auth/popup-blocked':
      return 'Your browser blocked the Google sign-in popup. Please allow popups for this site and try again.';

    case 'auth/unauthorized-domain': {
      const host = hostname?.trim() || 'this domain';
      return `Google Sign-In isn't authorized for "${host}". Add it in Firebase Console → Authentication → Settings → Authorized domains.`;
    }

    case 'auth/operation-not-allowed':
      return 'Google Sign-In is disabled for this project. Enable the Google provider in Firebase Console → Authentication → Sign-in method.';

    case 'auth/network-request-failed':
      return 'Network error during Google Sign-In. Check your connection and try again.';

    case 'auth/web-storage-unsupported':
      return 'Browser storage is blocked or unavailable. Enable cookies/storage for this site and try again.';

    case 'auth/operation-not-supported-in-this-environment':
      return 'Google Sign-In popup is not supported in this browser environment. Try opening the app in a new tab.';

    case 'auth/too-many-requests':
      return 'Too many sign-in attempts right now. Please wait a moment and try again.';

    case 'auth/user-disabled':
      return 'This Google account has been disabled in Firebase Authentication.';

    case 'auth/account-exists-with-different-credential':
      return 'An account already exists with this email using a different sign-in method.';

    case 'auth/invalid-api-key':
    case 'auth/app-not-authorized':
    case 'auth/auth-domain-config-required':
    case 'auth/invalid-oauth-client-id':
      return `Firebase Auth configuration error (${code}). Please check your Firebase project settings.`;

    case 'auth/internal-error':
      return 'Google Sign-In hit an internal error. Make sure popups and third-party auth frames are allowed, then try again.';

    default:
      return code
        ? `Google Sign-In failed (${code}). Please try again.`
        : 'Google Sign-In failed. Please allow popups and try again.';
  }
}

export function getCloudSyncErrorMessage(
  err: unknown,
  action: 'load' | 'save' | 'init'
): string {
  const msg = err instanceof Error ? err.message : String(err);
  const code = extractFirebaseErrorCode(err);

  if (msg.toLowerCase().includes('quota exceeded') || code === 'resource-exhausted') {
    return 'Cloud save quota reached for today. It resets at midnight Pacific.';
  }
  if (code === 'permission-denied' || msg.toLowerCase().includes('missing or insufficient permissions')) {
    return 'Cloud sync permission denied. Sign out and sign back in with a verified Google account.';
  }
  if (code === 'unavailable' || msg.toLowerCase().includes('offline')) {
    return action === 'load'
      ? 'Could not reach cloud saves right now. Check your connection and retry.'
      : 'Offline — cloud progress will retry when you reconnect.';
  }

  if (action === 'load') return 'Unable to load your saved cloud progress.';
  if (action === 'init') return 'Could not initialize your cloud profile.';
  return 'Could not save cloud progress. Try again shortly.';
}
