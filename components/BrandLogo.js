import Image from 'next/image';

export default function BrandLogo({ variant = 'default' }) {
  const src = variant === 'light' ? '/codevalt-logo-light.png' : '/codevalt-logo.png';
  return <Image src={src} alt="CodeVault logo" width={358} height={275} />;
}
