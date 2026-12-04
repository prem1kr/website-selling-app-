'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSelector } from 'react-redux';
import RouteGuard from '../../components/RouteGuard';
import BrandLogo from '../../components/BrandLogo';
import LogoutButton from '../../components/LogoutButton';
import NotificationCenter from '../../components/NotificationCenter';

export default function SellerLayout({ children }) {
  const pathname = usePathname();
  const profile = useSelector((state) => state.seller.profile);
  const links = [
    { href:'/seller', label:'⌂ Overview' },
    { href:'/seller/add-product', label:'＋ Add product' },
    { href:'/seller/products', label:'▦ All products' },
    { href:'/seller/orders', label:'▣ User purchases' },
    { href:'/seller/reviews', label:'★ Reviews' },
    { href:'/seller/payouts', label:'◉ Payouts' },
    { href:'/seller/profile', label:'♙ Profile' }
  ];

  return (
    <RouteGuard requiredRole="seller">
      <main className="dashboard-page">
        <aside className="sidebar">
          <Link className="logo" href="/" aria-label="codeVALT home"><BrandLogo /></Link>
          <NotificationCenter />
          <nav>
            {links.map(link => (
              <Link className={pathname===link.href?'active':''} href={link.href} key={link.href}>{link.label}</Link>
            ))}
          </nav>
          <div className="seller-profile">
            <Link className="seller-profile-info" href="/seller/profile"><div className="avatar">{profile?.profileImage ? <img src={profile.profileImage} alt="" /> : profile?.name?.slice(0, 2).toUpperCase() || 'AK'}</div><div><strong>{profile?.displayName || profile?.name || 'Seller account'}</strong><span>Seller account</span></div></Link>
            <LogoutButton />
          </div>
        </aside>
        {children}
      </main>
    </RouteGuard>
  );
}
