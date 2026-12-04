import Image from 'next/image';

export default function BrandLogo({ variant = 'default' }) {
  const variantClass = variant === 'light' ? ' brand-logo-light' : '';
  return (
    <span className={`brand-logo${variantClass}`}>
      <span className="brand-logo-symbol" aria-hidden="true">
        <Image className="brand-logo-icon" src="/codevalt-logo.png" alt="" width={358} height={275} />
      </span>
      <span className="brand-logo-wordmark" aria-label="codeVALT">
        <span className="brand-logo-code">code</span>
        <span className="brand-logo-valt">VALT</span>
      </span>
    </span>
  );
}
