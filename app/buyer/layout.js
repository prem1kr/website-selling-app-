'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSelector } from 'react-redux';
import RouteGuard from '../../components/RouteGuard';
import BrandLogo from '../../components/BrandLogo';
import LogoutButton from '../../components/LogoutButton';
import NotificationCenter from '../../components/NotificationCenter';

export default function BuyerLayout({ children }) {
  const pathname = usePathname();
  const profile = useSelector((state) => state.buyer.profile);
  const links = [
    { href:'/buyer', label:'⌂ My library' },
    { href:'/buyer/downloads', label:'↓ Downloads' },
    { href:'/buyer/purchases', label:'▣ Purchases' },
    { href:'/buyer/favorites', label:'♡ Favorites' },
    { href:'/buyer/marketplace', label:'⌕ Marketplace' },
    { href:'/buyer/profile', label:'♙ Profile' }
  ];

  return (
    <RouteGuard requiredRole="buyer">
      <main className="dashboard-page">
        <aside className="sidebar">
          <Link className="logo" href="/" aria-label="codeVALT home"><BrandLogo /></Link>
          <NotificationCenter />
          <nav>{links.map(link=><Link className={pathname===link.href?'active':''} href={link.href} key={link.href}>{link.label}</Link>)}</nav>
          <div className="seller-profile">
            <Link className="seller-profile-info" href="/buyer/profile"><div className="avatar buyer-avatar">{profile?.profileImage ? <img src={profile.profileImage} alt="" /> : profile?.name?.slice(0, 2).toUpperCase() || 'SM'}</div><div><strong>{profile?.name || 'Buyer account'}</strong><span>Buyer account</span></div></Link>
            <LogoutButton />
          </div>
        </aside>
        {children}
      </main>
    </RouteGuard>
  );
}
