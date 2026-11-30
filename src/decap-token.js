// Reuse the AuthStore key in the pinned Decap CMS 3.17.1 bundle.
export function readToken(storage) {
  try {
    const user = JSON.parse(storage.getItem('decap-cms-user'));
    return typeof user?.token === 'string' && /^[A-Za-z0-9_]+$/.test(user.token) ? user.token : null;
  } catch { return null; }
}
