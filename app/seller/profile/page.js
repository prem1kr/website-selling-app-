'use client';

import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import CloudinaryUpload from '../../../components/CloudinaryUpload';
import requestJson from '../../../lib/redux/requestJson';
import {
  clearSellerProfileError,
  clearSellerProfileSaved,
  fetchSellerProfile,
  saveSellerProfile,
  setActiveSellerProfileTab,
  setSellerProfileError,
  setSellerProfileField,
  setSellerProfileImage,
} from '../../../lib/features/seller/sellerSlice';

const initialProfileImageUploadState = { uploading: false, error: '', uploadedFile: '', previewUrl: '' };

export default function SellerProfile() {
  const dispatch = useDispatch();
  const [profileImageUploadState, setProfileImageUploadState] = useState(initialProfileImageUploadState);
  const [profileImageNotice, setProfileImageNotice] = useState('');
  const [linkedAccountId, setLinkedAccountId] = useState('');
  const [accountSaving, setAccountSaving] = useState(false);
  const [accountError, setAccountError] = useState('');
  const [accountNotice, setAccountNotice] = useState('');
  const {
    profile,
    profileForm,
    profileStatus,
    profileError,
    profileSaving,
    profileSaved,
    activeProfileTab: active,
  } = useSelector((state) => state.seller);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('tab') === 'payment') {
      dispatch(setActiveSellerProfileTab('payment'));
    }
    dispatch(fetchSellerProfile());
  }, [dispatch]);

  function saveProfile(event) {
    event.preventDefault();
    dispatch(clearSellerProfileError());
    if (active === 'security' && profileForm.newPassword !== profileForm.confirmPassword) {
      dispatch(setSellerProfileError('New passwords do not match.'));
      return;
    }

    dispatch(saveSellerProfile({ section: active, fields: profileForm })).then((action) => {
      if (saveSellerProfile.fulfilled.match(action)) {
        setTimeout(() => dispatch(clearSellerProfileSaved()), 2200);
      }
    });
  }

  function changeProfileField(event) {
    dispatch(setSellerProfileField({ field: event.target.name, value: event.target.value }));
  }

  function changeProfileImageUploadState(changes) {
    setProfileImageUploadState((current) => ({ ...current, ...changes }));
    if (changes.uploading) setProfileImageNotice('');
  }

  async function saveProfileImage(asset) {
    const result = await requestJson('/api/users/me', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ profileImage: asset.url }),
    });
    dispatch(setSellerProfileImage(result.user.profileImage));
    setProfileImageNotice('Profile photo updated.');
  }

  function changeTab(tab) {
    dispatch(setActiveSellerProfileTab(tab));
  }

  async function submitPaymentAccount(event) {
    event.preventDefault();
    setAccountSaving(true);
    setAccountError('');
    setAccountNotice('');
    try {
      await requestJson('/api/seller/payouts', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ linkedAccountId }),
      });
      setLinkedAccountId('');
      setAccountNotice('Payout account submitted. It will take effect after administrator verification.');
      await dispatch(fetchSellerProfile());
    } catch (error) {
      setAccountError(error.message);
    } finally {
      setAccountSaving(false);
    }
  }

  return (
    <section className="dashboard-main">
      <header className="dashboard-header"><div><p>SELLER ACCOUNT</p><h1>Profile settings</h1></div></header>
      <div className="profile-layout">
        <aside className="panel profile-sidebar">
          <div className="profile-avatar-wrap">
            <div className="profile-avatar">
              {profile?.profileImage
                ? <img src={profile.profileImage} alt={`${profile.name || 'Seller'} profile`} />
                : profile?.name?.slice(0, 2).toUpperCase() || 'AK'}
            </div>
            <CloudinaryUpload
              accept="image/jpeg,image/png,image/webp"
              className="profile-image-upload"
              compact
              icon="📷"
              title="profile photo"
              maxFileSize={5 * 1024 * 1024}
              maxFileSizeLabel="5 MB"
              onUpload={saveProfileImage}
              uploadState={profileImageUploadState}
              onUploadStateChange={changeProfileImageUploadState}
            />
          </div>
          {profileImageUploadState.error && <p className="profile-image-feedback error" role="alert">{profileImageUploadState.error}</p>}
          {profileImageNotice && <p className="profile-image-feedback" role="status">{profileImageNotice}</p>}
          <h2>{profile?.displayName||profile?.name||'Seller profile'}</h2><p>@{profile?.username||'seller'}</p><span className="status verified-status">Seller account</span>
          <div className="profile-menu"><button className={active==='profile'?'active':''} onClick={()=>changeTab('profile')}>◆ Profile</button><button className={active==='store'?'active':''} onClick={()=>changeTab('store')}>▦ Store details</button><button className={active==='payment'?'active':''} onClick={()=>changeTab('payment')}>◉ Receiver payment</button><button className={active==='security'?'active':''} onClick={()=>changeTab('security')}>⚿ Security</button></div>
        </aside>

        <div className="profile-content" key={profile?.id||'loading'}>
          {profileError&&<p className="auth-error" role="alert">{profileError}</p>}
          {profileStatus==='loading'&&<p className="empty-state">Loading profile…</p>}
          {active==='profile'&&<form className="panel profile-card" onSubmit={saveProfile}><div className="panel-heading"><div><p>PERSONAL INFORMATION</p><h2>Profile details</h2></div><button className="primary-action" type="submit" disabled={profileSaving}>{profileSaving?'Saving…':'Save changes'}</button></div><div className="profile-fields"><label>Full name<input name="name" value={profileForm.name} onChange={changeProfileField} required /></label><label>Display name<input name="displayName" value={profileForm.displayName} onChange={changeProfileField} /></label><label>Email address<input type="email" value={profile?.email||''} readOnly /></label><label>Phone number<input name="phone" value={profileForm.phone} onChange={changeProfileField} /></label><label>Country<select name="country" value={profileForm.country} onChange={changeProfileField}><option value="">Select country</option><option>United States</option><option>United Kingdom</option><option>Canada</option><option>Australia</option><option>India</option></select></label><label>Website<input name="website" type="url" value={profileForm.website} onChange={changeProfileField} /></label><label>Username<input name="username" value={profileForm.username} onChange={changeProfileField} /></label><label className="profile-wide">Professional bio<textarea name="bio" value={profileForm.bio} onChange={changeProfileField} /></label></div></form>}

          {active==='store'&&<form className="panel profile-card" onSubmit={saveProfile}><div className="panel-heading"><div><p>STORE INFORMATION</p><h2>Public seller profile</h2></div><button className="primary-action" type="submit" disabled={profileSaving}>{profileSaving?'Saving…':'Save store'}</button></div><div className="profile-fields"><label>Store name<input name="displayName" value={profileForm.displayName} onChange={changeProfileField} required /></label><label>Store category<select name="storeCategory" value={profileForm.storeCategory} onChange={changeProfileField}><option value="">Select category</option><option>Dashboard</option><option>Website</option><option>Mobile app</option><option>UI kit</option></select></label><label className="profile-wide">Store description<textarea name="bio" value={profileForm.bio} onChange={changeProfileField} /></label></div></form>}

          {active==='payment'&&<section className="panel profile-card"><div className="panel-heading"><div><p>PAYOUT SETTINGS</p><h2>Razorpay Route</h2></div></div><div className="profile-fields"><p className="profile-wide">Account: <b>{profile?.razorpayLinkedAccountMasked||'Not submitted'}</b> · Verification: <b>{profile?.razorpayLinkedAccountApprovalStatus==='approved'&&profile?.razorpayLinkedAccountStatus==='activated'?'Approved':profile?.razorpayLinkedAccountApprovalStatus==='pending'?'Pending administrator verification':'Not verified'}</b>. Enter your Razorpay Route linked-account ID below. Do not enter bank details here; add them through Razorpay’s secure onboarding.</p>{accountError&&<p className="profile-wide auth-error" role="alert">{accountError}</p>}{accountNotice&&<p className="profile-wide profile-payment-notice" role="status">{accountNotice}</p>}<form className="profile-wide profile-payment-form" onSubmit={submitPaymentAccount}><label>Razorpay Route linked-account ID<input value={linkedAccountId} onChange={(event)=>setLinkedAccountId(event.target.value)} placeholder="acc_…" autoComplete="off" required /></label><button className="primary-action" type="submit" disabled={accountSaving}>{accountSaving?'Submitting…':profile?.razorpayLinkedAccountMasked?'Update payout account':'Submit payout account'}</button><small>New or updated payout accounts require administrator verification before they can receive payments.</small></form></div></section>}

          {active==='security'&&<form className="panel profile-card" onSubmit={saveProfile}><div className="panel-heading"><div><p>ACCOUNT SECURITY</p><h2>Password & security</h2></div><button className="primary-action" type="submit" disabled={profileSaving}>{profileSaving?'Updating…':'Update password'}</button></div><div className="profile-fields"><label>Current password<input name="currentPassword" type="password" value={profileForm.currentPassword} onChange={changeProfileField} required /></label><label>New password<input name="newPassword" type="password" value={profileForm.newPassword} onChange={changeProfileField} minLength="8" required /></label><label>Confirm password<input name="confirmPassword" type="password" value={profileForm.confirmPassword} onChange={changeProfileField} minLength="8" required /></label></div></form>}
        </div>
      </div>
      {profileSaved&&<div className="profile-toast">✓ Changes saved</div>}
    </section>
  );
}
