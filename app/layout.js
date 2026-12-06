import './globals.css';
import Providers from './providers';
import MarketplaceAI from '../components/MarketplaceAI';

export const metadata = {
  title: 'codeVALT — Digital Goods Marketplace',
  description: 'Discover, buy, and sell premium websites, apps, UI kits, and source code.',
  icons: { icon: '/favicon.svg' },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body><Providers>{children}<MarketplaceAI /></Providers></body>
    </html>
  );
}
