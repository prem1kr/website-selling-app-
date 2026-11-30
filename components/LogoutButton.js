'use client';

import { useDispatch, useSelector } from 'react-redux';
import { useRouter } from 'next/navigation';
import { logoutUser } from '../lib/features/auth/authSlice';

export default function LogoutButton() {
  const dispatch = useDispatch();
  const router = useRouter();
  const { logoutError, logoutStatus } = useSelector((state) => state.auth);
  const isLoggingOut = logoutStatus === 'loading';

  async function handleLogout() {
    const result = await dispatch(logoutUser());
    if (logoutUser.fulfilled.match(result)) router.replace('/signin');
  }

  return (
    <div className="sidebar-logout-wrap">
      <button className="sidebar-logout" type="button" onClick={handleLogout} disabled={isLoggingOut}>
        {isLoggingOut ? 'Signing out…' : 'Sign out'}
      </button>
      {logoutError && <p className="sidebar-logout-error" role="alert">{logoutError}</p>}
    </div>
  );
}
