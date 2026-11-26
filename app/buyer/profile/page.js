'use client';

import { useEffect, useState } from 'react';

export default function BuyerProfile() {
  const [saved,setSaved]=useState(false);
  const [active,setActive]=useState('profile');
  const [profile,setProfile]=useState(null);
  const [error,setError]=useState('');

  useEffect(()=>{
    fetch('/api/auth/me').then(async response=>{
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||'Unable to load profile.');
      if(!result.user)throw new Error('Sign in with a buyer account to view this profile.');
      setProfile(result.user);
    }).catch(loadError=>setError(loadError.message||'Unable to load profile.'));
  },[]);

  async function saveProfile(event){
    event.preventDefault();
    setError('');
    const data=Object.fromEntries(new FormData(event.currentTarget).entries());
    const isSecurity=active==='security';
    const endpoint=isSecurity?'/api/auth/password':'/api/users/me';
    const body=isSecurity?{currentPassword:data.currentPassword,newPassword:data.newPassword}:data;
    if(isSecurity&&data.newPassword!==data.confirmPassword){setError('New passwords do not match.');return;}

    try{
      const response=await fetch(endpoint,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||'Unable to save changes.');
      if(result.user)setProfile(result.user);
      setSaved(true);setTimeout(()=>setSaved(false),2200);
    }catch(saveError){setError(saveError.message||'Unable to save changes.');}
  }

  return (
    <section className="dashboard-main">
      <header className="dashboard-header"><div><p>BUYER ACCOUNT</p><h1>Profile settings</h1></div></header>
      <div className="profile-layout">
        <aside className="panel profile-sidebar">
          <div className="profile-avatar-wrap"><div className="profile-avatar buyer-profile-avatar">{profile?.name?.slice(0,2).toUpperCase()||'SM'}</div><button title="Change profile photo">📷</button></div>
          <h2>{profile?.name||'Buyer profile'}</h2><p>{profile?.email||''}</p><span className="status">Buyer account</span>
          <div className="profile-menu"><button className={active==='profile'?'active':''} onClick={()=>setActive('profile')}>◆ Profile</button><button className={active==='payment'?'active':''} onClick={()=>setActive('payment')}>▦ Payment methods</button><button className={active==='billing'?'active':''} onClick={()=>setActive('billing')}>⌂ Billing address</button><button className={active==='security'?'active':''} onClick={()=>setActive('security')}>⚿ Security</button></div>
        </aside>

        <div className="profile-content" key={profile?.id||'loading'}>
          {error&&<p className="auth-error" role="alert">{error}</p>}
          {active==='profile'&&<form className="panel profile-card" onSubmit={saveProfile}><div className="panel-heading"><div><p>PERSONAL INFORMATION</p><h2>Profile details</h2></div><button className="primary-action" type="submit">Save changes</button></div><div className="profile-fields"><label>Full name<input name="name" defaultValue={profile?.name||''} required /></label><label>Username<input name="username" defaultValue={profile?.username||''} /></label><label>Email address<input type="email" value={profile?.email||''} readOnly /></label><label>Phone number<input name="phone" defaultValue={profile?.phone||''} /></label><label>Country<select name="country" defaultValue={profile?.country||''}><option value="">Select country</option><option>United States</option><option>United Kingdom</option><option>Canada</option><option>Australia</option><option>India</option></select></label><label>Language<select name="language" defaultValue={profile?.language||''}><option value="">Select language</option><option>English</option><option>Spanish</option><option>French</option><option>Hindi</option></select></label><label className="profile-wide">About me<textarea name="bio" defaultValue={profile?.bio||''} /></label></div></form>}

          {active==='payment'&&<section className="panel profile-card"><div className="panel-heading"><div><p>PAYMENT METHODS</p><h2>Secure checkout</h2></div></div><div className="profile-fields"><p className="profile-wide">Card information is collected securely by Stripe during checkout. Vendo does not store card numbers or security codes.</p></div></section>}

          {active==='billing'&&<form className="panel profile-card" onSubmit={saveProfile}><div className="panel-heading"><div><p>BILLING INFORMATION</p><h2>Billing address</h2></div><button className="primary-action" type="submit">Save address</button></div><div className="profile-fields"><label>Company<input name="company" defaultValue={profile?.company||''} /></label><label className="profile-wide">Street address<input name="address" defaultValue={profile?.address||''} /></label><label>City<input name="city" defaultValue={profile?.city||''} /></label><label>State / Province<input name="state" defaultValue={profile?.state||''} /></label><label>Postal code<input name="postalCode" defaultValue={profile?.postalCode||''} /></label><label>Country<select name="country" defaultValue={profile?.country||''}><option value="">Select country</option><option>United States</option><option>United Kingdom</option><option>Canada</option><option>Australia</option><option>India</option></select></label></div></form>}

          {active==='security'&&<form className="panel profile-card" onSubmit={saveProfile}><div className="panel-heading"><div><p>ACCOUNT SECURITY</p><h2>Update password</h2></div><button className="primary-action" type="submit">Update password</button></div><div className="profile-fields"><label>Current password<input name="currentPassword" type="password" required /></label><label>New password<input name="newPassword" type="password" minLength="8" required /></label><label>Confirm password<input name="confirmPassword" type="password" minLength="8" required /></label></div></form>}
        </div>
      </div>
      {saved&&<div className="profile-toast">✓ Changes saved</div>}
    </section>
  );
}
