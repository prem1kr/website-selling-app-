'use client';

import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  clearProfileError,
  clearProfileSaved,
  fetchBuyerProfile,
  saveBuyerProfile,
  setActiveProfileTab,
  setProfileError,
  setProfileField,
} from '../../../lib/features/buyer/buyerSlice';

export default function BuyerProfile() {
  const dispatch = useDispatch();
  const {
    profile,
    profileForm,
    profileStatus,
    profileError,
    profileSaving,
    profileSaved,
    activeProfileTab: active,
  } = useSelector((state) => state.buyer);

  useEffect(() => {
    dispatch(fetchBuyerProfile());
  }, [dispatch]);

  function saveProfile(event) {
    event.preventDefault();
    dispatch(clearProfileError());
    if (active === 'security' && profileForm.newPassword !== profileForm.confirmPassword) {
      dispatch(setProfileError('New passwords do not match.'));
      return;
    }

    dispatch(saveBuyerProfile({ section: active, fields: profileForm })).then((action) => {
      if (saveBuyerProfile.fulfilled.match(action)) {
        setTimeout(() => dispatch(clearProfileSaved()), 2200);
      }
    });
  }

  function changeProfileField(event) {
    dispatch(setProfileField({ field: event.target.name, value: event.target.value }));
  }

  function changeTab(tab) {
    dispatch(setActiveProfileTab(tab));
  }

  return (
    <section className="dashboard-main">
      <header className="dashboard-header"><div><p>BUYER ACCOUNT</p><h1>Profile settings</h1></div></header>
      <div className="profile-layout">
        <aside className="panel profile-sidebar">
          <div className="profile-avatar-wrap"><div className="profile-avatar buyer-profile-avatar">{profile?.name?.slice(0,2).toUpperCase()||'SM'}</div><button title="Change profile photo">📷</button></div>
          <h2>{profile?.name||'Buyer profile'}</h2><p>{profile?.email||''}</p><span className="status">Buyer account</span>
          <div className="profile-menu"><button className={active==='profile'?'active':''} onClick={()=>changeTab('profile')}>◆ Profile</button><button className={active==='payment'?'active':''} onClick={()=>changeTab('payment')}>▦ Payment methods</button><button className={active==='billing'?'active':''} onClick={()=>changeTab('billing')}>⌂ Billing address</button><button className={active==='security'?'active':''} onClick={()=>changeTab('security')}>⚿ Security</button></div>
        </aside>

        <div className="profile-content" key={profile?.id||'loading'}>
          {profileError&&<p className="auth-error" role="alert">{profileError}</p>}
          {profileStatus==='loading'&&<p className="empty-state">Loading profile…</p>}
          {active==='profile'&&<form className="panel profile-card" onSubmit={saveProfile}><div className="panel-heading"><div><p>PERSONAL INFORMATION</p><h2>Profile details</h2></div><button className="primary-action" type="submit" disabled={profileSaving}>{profileSaving?'Saving…':'Save changes'}</button></div><div className="profile-fields"><label>Full name<input name="name" value={profileForm.name} onChange={changeProfileField} required /></label><label>Username<input name="username" value={profileForm.username} onChange={changeProfileField} /></label><label>Email address<input type="email" value={profile?.email||''} readOnly /></label><label>Phone number<input name="phone" value={profileForm.phone} onChange={changeProfileField} /></label><label>Country<select name="country" value={profileForm.country} onChange={changeProfileField}><option value="">Select country</option><option>United States</option><option>United Kingdom</option><option>Canada</option><option>Australia</option><option>India</option></select></label><label>Language<select name="language" value={profileForm.language} onChange={changeProfileField}><option value="">Select language</option><option>English</option><option>Spanish</option><option>French</option><option>Hindi</option></select></label><label className="profile-wide">About me<textarea name="bio" value={profileForm.bio} onChange={changeProfileField} /></label></div></form>}

          {active==='payment'&&<section className="panel profile-card"><div className="panel-heading"><div><p>PAYMENT METHODS</p><h2>Secure checkout</h2></div></div><div className="profile-fields"><p className="profile-wide">Card information is collected securely by Stripe during checkout. Vendo does not store card numbers or security codes.</p></div></section>}

          {active==='billing'&&<form className="panel profile-card" onSubmit={saveProfile}><div className="panel-heading"><div><p>BILLING INFORMATION</p><h2>Billing address</h2></div><button className="primary-action" type="submit" disabled={profileSaving}>{profileSaving?'Saving…':'Save address'}</button></div><div className="profile-fields"><label>Company<input name="company" value={profileForm.company} onChange={changeProfileField} /></label><label className="profile-wide">Street address<input name="address" value={profileForm.address} onChange={changeProfileField} /></label><label>City<input name="city" value={profileForm.city} onChange={changeProfileField} /></label><label>State / Province<input name="state" value={profileForm.state} onChange={changeProfileField} /></label><label>Postal code<input name="postalCode" value={profileForm.postalCode} onChange={changeProfileField} /></label><label>Country<select name="country" value={profileForm.country} onChange={changeProfileField}><option value="">Select country</option><option>United States</option><option>United Kingdom</option><option>Canada</option><option>Australia</option><option>India</option></select></label></div></form>}

          {active==='security'&&<form className="panel profile-card" onSubmit={saveProfile}><div className="panel-heading"><div><p>ACCOUNT SECURITY</p><h2>Update password</h2></div><button className="primary-action" type="submit" disabled={profileSaving}>{profileSaving?'Updating…':'Update password'}</button></div><div className="profile-fields"><label>Current password<input name="currentPassword" type="password" value={profileForm.currentPassword} onChange={changeProfileField} required /></label><label>New password<input name="newPassword" type="password" value={profileForm.newPassword} onChange={changeProfileField} minLength="8" required /></label><label>Confirm password<input name="confirmPassword" type="password" value={profileForm.confirmPassword} onChange={changeProfileField} minLength="8" required /></label></div></form>}
        </div>
      </div>
      {profileSaved&&<div className="profile-toast">✓ Changes saved</div>}
    </section>
  );
}
