'use client';

import { useDispatch, useSelector } from 'react-redux';
import { setAdminSettingsField } from '../../../lib/features/admin/adminSlice';

export default function AdminSettings() {
  const dispatch = useDispatch();
  const settings = useSelector((state) => state.admin.settings);
  const setField = (field) => (event) => {
    const value = event.target.type === 'checkbox' ? event.target.checked : event.target.value;
    dispatch(setAdminSettingsField({ field, value }));
  };

  return (
    <section className="dashboard-main">
      <header className="dashboard-header"><div><p>PLATFORM SETTINGS</p><h1>Administrator settings</h1></div><button className="primary-action">Save changes</button></header>
      <div className="settings-layout">
        <aside className="settings-menu panel"><button className="active">General</button><button>Marketplace</button><button>Payments</button><button>Notifications</button><button>Security</button></aside>
        <div className="settings-content">
          <section className="panel settings-card"><div className="panel-heading"><div><p>GENERAL</p><h2>Marketplace information</h2></div></div><div className="settings-fields"><label>Platform name<input value={settings.platformName} onChange={setField('platformName')} /></label><label>Support email<input value={settings.supportEmail} onChange={setField('supportEmail')} /></label><label>Contact address<input value={settings.contactAddress} onChange={setField('contactAddress')} /></label></div></section>
          <section className="panel settings-card"><div className="panel-heading"><div><p>SELLER POLICY</p><h2>Marketplace rules</h2></div></div><div className="toggle-list"><label><span><b>Seller approval</b><small>Require admin approval before new sellers publish</small></span><input type="checkbox" checked={settings.sellerApproval} onChange={setField('sellerApproval')} /></label><label><span><b>Product moderation</b><small>Review every product before it appears publicly</small></span><input type="checkbox" checked={settings.productModeration} onChange={setField('productModeration')} /></label><label><span><b>Buyer source downloads</b><small>Allow secure download access after payment</small></span><input type="checkbox" checked={settings.buyerDownloads} onChange={setField('buyerDownloads')} /></label></div></section>
          <section className="panel settings-card"><div className="panel-heading"><div><p>PAYMENTS</p><h2>Commission & payout</h2></div></div><div className="settings-fields form-grid"><label>Platform commission (%)<input type="number" value={settings.commission} onChange={setField('commission')} /></label><label>Payout schedule<select value={settings.payoutSchedule} onChange={setField('payoutSchedule')}><option>Weekly</option><option>Every 2 weeks</option><option>Monthly</option></select></label></div></section>
        </div>
      </div>
    </section>
  );
}
