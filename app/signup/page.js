'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import BrandLogo from '../../components/BrandLogo';

export default function SignUp() {
  const router = useRouter();
  const [role, setRole] = useState('buyer');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (!name || !email || !password) {
      setError('Enter your name, email, and password.');
      return;
    }
    if (password.length < 8) {
      setError('Password must contain at least 8 characters.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const response = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, role }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to create the account.');
      router.replace(result.user.role === 'seller' ? '/seller' : '/buyer');
    } catch (submitError) {
      setError(submitError.message || 'Unable to create the account.');
      setSubmitting(false);
    }
  }

  return (
    <main className="auth-shell">
      <section className="auth-brand">
        <Link className="logo auth-logo" href="/" aria-label="codeVALT home"><BrandLogo variant="light" /></Link>
        <div className="auth-brand-copy"><p>JOIN THE MARKETPLACE</p><h1>Turn ideas into<br/><em>real opportunities.</em></h1><span>Create a buyer or seller account and get started.</span></div>
        <div className="auth-art"><div/><div/><div/></div>
      </section>

      <section className="auth-panel">
        <div className="auth-card signup-card">
          <div className="auth-mobile-logo"><Link className="logo auth-logo" href="/" aria-label="codeVALT home"><BrandLogo /></Link></div>
          <p className="overline">CREATE ACCOUNT</p>
          <h2>Join codeVALT</h2>
          <p className="auth-subtitle">Choose how you want to use the marketplace.</p>

          <div className="role-switch" aria-label="Account type">
            <button className={role==='buyer'?'active':''} type="button" onClick={()=>setRole('buyer')}><span>♡</span><b>Buyer</b><small>Discover products</small></button>
            <button className={role==='seller'?'active':''} type="button" onClick={()=>setRole('seller')}><span>⌂</span><b>Seller</b><small>Sell & earn</small></button>
          </div>

          <form className="auth-form" onSubmit={submit}>
            <label>Full name<input value={name} onChange={e=>setName(e.target.value)} placeholder="Sarah Miller" /></label>
            <label>Email address<input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com" /></label>
            <label>Password<div className="password-field"><input id="signup-password" type={showPassword ? 'text' : 'password'} minLength="8" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Minimum 8 characters" /><button type="button" aria-controls="signup-password" aria-pressed={showPassword} aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={()=>setShowPassword(value=>!value)}>{showPassword ? 'Hide' : 'Show'}</button></div></label>
            <label className="terms-check"><input type="checkbox" required/> I agree to the Terms of Service and Privacy Policy</label>
            {error && <p className="auth-error">{error}</p>}
            <button className="auth-submit" type="submit" disabled={submitting}>{submitting ? 'Creating account…' : `Create ${role} account`}</button>
          </form>

          <p className="auth-switch">Already have an account? <Link href="/signin">Sign in</Link></p>
        </div>
      </section>
    </main>
  );
}
