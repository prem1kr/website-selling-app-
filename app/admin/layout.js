'use client';

import './admin.css';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import RouteGuard from '../../components/RouteGuard';
import BrandLogo from '../../components/BrandLogo';
import LogoutButton from '../../components/LogoutButton';
import NotificationCenter from '../../components/NotificationCenter';

export default function AdminLayout({ children }) {
  const pathname = usePathname();
  const links = [
    { href:'/admin', label:'⌂ Command center' },
    { href:'/admin/users', label:'♙ Users' },
    { href:'/admin/sellers', label:'◆ Sellers' },
    { href:'/admin/products', label:'▦ Products' },
    { href:'/admin/reviews', label:'★ Reviews' },
    { href:'/admin/payouts', label:'◉ Payouts' },
    { href:'/admin/payments', label:'$ Payments' },
    { href:'/admin/notifications', label:'▣ Notifications' },
    { href:'/admin/settings', label:'⚙ Settings' }
  ];

  return (
    <RouteGuard requiredRole="admin">
      <main className="dashboard-page admin-page">
        <aside className="sidebar">
          <Link className="logo" href="/" aria-label="codeVALT home"><BrandLogo /></Link>
          <NotificationCenter />
          <nav>
            {links.map(link => <Link className={pathname===link.href?'active':''} href={link.href} key={link.href}>{link.label}</Link>)}
          </nav>
          <div className="seller-profile">
            <div className="seller-profile-info"><div className="avatar admin-avatar">VD</div><div><strong>Main administrator</strong><span>Administrator account</span></div></div>
            <LogoutButton />
          </div>
        </aside>
        {children}
      </main>
    </RouteGuard>
  );
}
