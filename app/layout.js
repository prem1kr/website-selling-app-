import './globals.css';
import Providers from './providers';

export const metadata = {
  title: 'codeVALT — Digital Goods Marketplace',
  description: 'Discover, buy, and sell premium websites, apps, UI kits, and source code.',
  icons: { icon: '/codevalt-logo.png' },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body><Providers>{children}</Providers></body>
    </html>
  );
}
