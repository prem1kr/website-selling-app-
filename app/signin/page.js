'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import BrandLogo from '../../components/BrandLogo';

export default function SignIn() {
  const router = useRouter();
  const [role, setRole] = useState('buyer');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (!email || !password) {
      setError('Enter your email and password.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, role }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to sign in.');
      router.replace(result.user.role === 'admin' ? '/admin' : result.user.role === 'seller' ? '/seller' : '/buyer');
    } catch (submitError) {
      setError(submitError.message || 'Unable to sign in.');
      setSubmitting(false);
    }
  }

  return (
    <main className="auth-shell">
      <section className="auth-brand">
        <Link className="logo auth-logo" href="/" aria-label="codeVALT home"><BrandLogo variant="light" /></Link>
        <div className="auth-brand-copy"><p>WELCOME BACK</p><h1>Build, discover,<br/><em>and do great work.</em></h1><span>Sign in to manage purchases or grow your seller studio.</span></div>
        <div className="auth-art"><div/><div/><div/></div>
      </section>

      <section className="auth-panel">
        <div className="auth-card">
          <div className="auth-mobile-logo"><Link className="logo auth-logo" href="/" aria-label="codeVALT home"><BrandLogo /></Link></div>
          <p className="overline">ACCOUNT ACCESS</p>
          <h2>Sign in</h2>
          <p className="auth-subtitle">Choose your account type and continue.</p>

          <div className="role-switch" aria-label="Account type">
            <button className={role==='buyer'?'active':''} type="button" onClick={()=>setRole('buyer')}><span>♡</span><b>Buyer</b><small>Buy & download</small></button>
            <button className={role==='seller'?'active':''} type="button" onClick={()=>setRole('seller')}><span>⌂</span><b>Seller</b><small>Sell products</small></button>
          </div>

          <form className="auth-form" onSubmit={submit}>
            <label>Email address<input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com" /></label>
            <label>Password<div className="password-field"><input id="signin-password" type={showPassword ? 'text' : 'password'} value={password} onChange={e=>setPassword(e.target.value)} placeholder="Enter your password" /><button type="button" aria-controls="signin-password" aria-pressed={showPassword} aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={()=>setShowPassword(value=>!value)}>{showPassword ? 'Hide' : 'Show'}</button></div></label>
            <div className="auth-options"><label><input type="checkbox" /> Remember me</label><button type="button">Forgot password?</button></div>
            {error && <p className="auth-error">{error}</p>}
            <button className="auth-submit" type="submit" disabled={submitting}>{submitting ? 'Signing in…' : `Sign in as ${role}`}</button>
          </form>

          <p className="auth-switch">New to codeVALT? <Link href="/signup">Create an account</Link></p>
        </div>
      </section>
    </main>
  );
}
