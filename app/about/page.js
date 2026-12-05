import Link from 'next/link';
import BrandLogo from '../../components/BrandLogo';

export const metadata = {
  title: 'About codeVALT — Digital Goods Marketplace',
  description: 'Learn how codeVALT helps buyers discover digital products and creators bring their work to market.',
};

export default function AboutPage() {
  return (
    <main className="site-page about-page">
      <header className="market-nav">
        <Link className="logo" href="/" aria-label="codeVALT home"><BrandLogo /></Link>
        <nav><Link href="/marketplace">Marketplace</Link><Link href="/about" aria-current="page">About us</Link></nav>
        <div className="nav-actions"><Link href="/signin">Sign in</Link><Link className="pill-dark" href="/signup">Start selling</Link></div>
      </header>

      <section className="about-hero">
        <div className="about-hero-copy">
          <p className="overline">ABOUT CODEVALT</p>
          <h1>Good ideas should be easier to <em>ship.</em></h1>
          <p>codeVALT brings digital creators and ambitious builders together. Discover ready-to-use websites, apps, UI kits, and source code—or share your own work with people ready to build with it.</p>
          <div className="home-actions"><Link className="primary-action" href="/marketplace">Explore the marketplace</Link><Link className="secondary-action" href="/signup">Become a seller</Link></div>
        </div>
        <div className="about-hero-art" aria-hidden="true">
          <div className="about-art-card">
            <span>IDEA → PRODUCT</span>
            <strong>Build<br />something<br /><em>brilliant.</em></strong>
            <div className="about-art-tags"><i>WEBSITES</i><i>APPS</i><i>CODE</i></div>
          </div>
        </div>
      </section>

      <section className="about-purpose">
        <div className="about-section-heading">
          <p className="overline">A MARKETPLACE BUILT FOR MAKING</p>
          <h2>Find your next starting point.<br /><em>Or publish one.</em></h2>
        </div>
        <div className="about-values-grid">
          <article className="about-value-card"><span>01</span><h3>For buyers</h3><p>Browse digital products by category, compare details, and find a practical foundation for your next project.</p><Link href="/marketplace">Discover products →</Link></article>
          <article className="about-value-card about-value-highlight"><span>02</span><h3>For creators</h3><p>Publish your websites, apps, UI kits, and code. Manage your products, orders, and earnings in one place.</p><Link href="/signup">Start selling →</Link></article>
          <article className="about-value-card"><span>03</span><h3>For growing ideas</h3><p>Spend less time starting from scratch and more time shaping the details that make a product your own.</p><Link href="/marketplace">Find your starting point →</Link></article>
        </div>
      </section>

      <section className="about-cta">
        <div><p className="overline">YOUR NEXT STEP STARTS HERE</p><h2>Make something people can build on.</h2></div>
        <div className="about-cta-actions"><Link className="primary-action" href="/marketplace">Browse products</Link><Link className="about-cta-secondary" href="/signup">Join as a creator ↗</Link></div>
      </section>
    </main>
  );
}
