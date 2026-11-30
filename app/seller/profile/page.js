'use client';

import { useEffect, useState } from 'react';

export default function SellerProfile() {
  const [saved,setSaved]=useState(false);
  const [active,setActive]=useState('profile');
  const [profile,setProfile]=useState(null);
  const [error,setError]=useState('');

  useEffect(()=>{
    if(new URLSearchParams(window.location.search).get('tab')==='payment')setActive('payment');
    fetch('/api/auth/me').then(async response=>{
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||'Unable to load profile.');
      if(!result.user)throw new Error('Sign in with a seller account to view this profile.');
      setProfile(result.user);
    }).catch(loadError=>setError(loadError.message||'Unable to load profile.'));
  },[]);

  async function saveProfile(event){
    event.preventDefault();
    setError('');
    const form=event.currentTarget;
    const data=Object.fromEntries(new FormData(form).entries());
    try{
      const endpoint=active==='security'?'/api/auth/password':'/api/users/me';
      const body=active==='security'?{
        currentPassword:data.currentPassword,
        newPassword:data.newPassword,
      }:data;
      if(active==='security'&&data.newPassword!==data.confirmPassword)throw new Error('New passwords do not match.');
      const response=await fetch(endpoint,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||'Unable to save changes.');
      if(result.user)setProfile(result.user);
      setSaved(true);setTimeout(()=>setSaved(false),2200);
    }catch(saveError){setError(saveError.message||'Unable to save changes.');}
  }

  return (
    <section className="dashboard-main">
      <header className="dashboard-header"><div><p>SELLER ACCOUNT</p><h1>Profile settings</h1></div></header>
      <div className="profile-layout">
        <aside className="panel profile-sidebar">
          <div className="profile-avatar-wrap"><div className="profile-avatar">AK</div><button title="Change profile photo">📷</button></div>
          <h2>{profile?.displayName||profile?.name||'Seller profile'}</h2><p>@{profile?.username||'seller'}</p><span className="status verified-status">Seller account</span>
          <div className="profile-menu"><button className={active==='profile'?'active':''} onClick={()=>setActive('profile')}>◆ Profile</button><button className={active==='store'?'active':''} onClick={()=>setActive('store')}>▦ Store details</button><button className={active==='payment'?'active':''} onClick={()=>setActive('payment')}>◉ Receiver payment</button><button className={active==='security'?'active':''} onClick={()=>setActive('security')}>⚿ Security</button></div>
        </aside>

        <div className="profile-content" key={profile?.id||'loading'}>
          {error&&<p className="auth-error" role="alert">{error}</p>}
          {active==='profile'&&<form className="panel profile-card" onSubmit={saveProfile}><div className="panel-heading"><div><p>PERSONAL INFORMATION</p><h2>Profile details</h2></div><button className="primary-action" type="submit">Save changes</button></div><div className="profile-fields"><label>Full name<input name="name" defaultValue={profile?.name||''} required /></label><label>Display name<input name="displayName" defaultValue={profile?.displayName||''} /></label><label>Email address<input type="email" value={profile?.email||''} readOnly /></label><label>Phone number<input name="phone" defaultValue={profile?.phone||''} /></label><label>Country<select name="country" defaultValue={profile?.country||''}><option value="">Select country</option><option>United States</option><option>United Kingdom</option><option>Canada</option><option>Australia</option><option>India</option></select></label><label>Website<input name="website" type="url" defaultValue={profile?.website||''} /></label><label>Username<input name="username" defaultValue={profile?.username||''} /></label><label className="profile-wide">Professional bio<textarea name="bio" defaultValue={profile?.bio||''} /></label></div></form>}

          {active==='store'&&<form className="panel profile-card" onSubmit={saveProfile}><div className="panel-heading"><div><p>STORE INFORMATION</p><h2>Public seller profile</h2></div><button className="primary-action" type="submit">Save store</button></div><div className="profile-fields"><label>Store name<input name="displayName" defaultValue={profile?.displayName||''} required /></label><label>Store category<select name="storeCategory" defaultValue={profile?.storeCategory||''}><option value="">Select category</option><option>Dashboard</option><option>Website</option><option>Mobile app</option><option>UI kit</option></select></label><label className="profile-wide">Store description<textarea name="bio" defaultValue={profile?.bio||''} /></label></div></form>}

          {active==='payment'&&<section className="panel profile-card"><div className="panel-heading"><div><p>PAYOUT SETTINGS</p><h2>Stripe Connect</h2></div></div><div className="profile-fields"><p className="profile-wide">Seller payouts are not enabled yet. Configure Stripe Connect before collecting or storing payout account details.</p></div></section>}

          {active==='security'&&<form className="panel profile-card" onSubmit={saveProfile}><div className="panel-heading"><div><p>ACCOUNT SECURITY</p><h2>Password & security</h2></div><button className="primary-action" type="submit">Update password</button></div><div className="profile-fields"><label>Current password<input name="currentPassword" type="password" required /></label><label>New password<input name="newPassword" type="password" minLength="8" required /></label><label>Confirm password<input name="confirmPassword" type="password" minLength="8" required /></label></div></form>}
        </div>
      </div>
      {saved&&<div className="profile-toast">✓ Changes saved</div>}
    </section>
  );
}
