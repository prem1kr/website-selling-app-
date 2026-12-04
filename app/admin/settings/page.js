'use client';

import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchAdminSettings, saveAdminSettings, setAdminSettingsField } from '../../../lib/features/admin/adminSlice';

const sections = [
  { id: 'general', label: 'General' },
  { id: 'marketplace', label: 'Marketplace' },
  { id: 'payments', label: 'Payments' },
];

export default function AdminSettings() {
  const dispatch = useDispatch();
  const { settings, settingsError, settingsSaved, settingsSaving, settingsStatus } = useSelector((state) => state.admin);
  const [activeSection, setActiveSection] = useState('general');

  useEffect(() => {
    if (settingsStatus === 'idle') dispatch(fetchAdminSettings());
  }, [dispatch, settingsStatus]);

  const setField = (field) => (event) => {
    const value = event.target.type === 'checkbox' ? event.target.checked : event.target.value;
    if (field === 'liveTransfersEnabled' && value && !window.confirm('Enable live Razorpay transfers and refunds? These actions move real money and cannot always be reversed automatically.')) return;
    dispatch(setAdminSettingsField({ field, value }));
  };

  async function saveSettings(event) {
    event.preventDefault();
    if (settingsStatus !== 'succeeded') return;
    await dispatch(saveAdminSettings(settings));
  }

  return (
    <form className="dashboard-main" onSubmit={saveSettings}>
      <header className="dashboard-header">
        <div><p>PLATFORM SETTINGS</p><h1>Administrator settings</h1></div>
        <button className="primary-action" type="submit" disabled={settingsStatus !== 'succeeded' || settingsSaving}>
          {settingsSaving ? 'Saving…' : 'Save changes'}
        </button>
      </header>
      {settingsError && <p className="empty-state" role="alert">{settingsError}</p>}
      {settingsSaved && <p className="profile-toast" role="status">Settings saved.</p>}

      {settingsStatus !== 'succeeded' ? (
        <p className="empty-state">{settingsStatus === 'loading' || settingsStatus === 'idle' ? 'Loading platform settings…' : 'Settings could not be loaded. Reload the page to try again.'}</p>
      ) : (
        <div className="settings-layout">
          <aside className="settings-menu panel" aria-label="Settings sections">
            {sections.map((section) => (
              <button
                className={activeSection === section.id ? 'active' : ''}
                key={section.id}
                type="button"
                aria-pressed={activeSection === section.id}
                onClick={() => setActiveSection(section.id)}
              >
                {section.label}
              </button>
            ))}
            <button type="button" disabled title="Email notifications are not configured">Notifications</button>
            <button type="button" disabled title="Additional security controls are not configured">Security</button>
          </aside>

          <div className="settings-content">
            {activeSection === 'general' && (
              <section className="panel settings-card">
                <div className="panel-heading"><div><p>GENERAL</p><h2>Marketplace information</h2></div></div>
                <div className="settings-fields">
                  <label>Platform name<input maxLength="100" value={settings.platformName} onChange={setField('platformName')} required /></label>
                  <label>Support email<input type="email" maxLength="254" value={settings.supportEmail} onChange={setField('supportEmail')} required /></label>
                  <label>Contact address<input maxLength="250" value={settings.contactAddress} onChange={setField('contactAddress')} /></label>
                </div>
              </section>
            )}

            {activeSection === 'marketplace' && (
              <section className="panel settings-card">
                <div className="panel-heading"><div><p>SELLER POLICY</p><h2>Marketplace rules</h2></div></div>
                <div className="toggle-list">
                  <label><span><b>Seller approval</b><small>Require admin approval before new sellers publish</small></span><input type="checkbox" checked={settings.sellerApproval} onChange={setField('sellerApproval')} /></label>
                  <label><span><b>Product moderation</b><small>Require admin review for new seller product submissions</small></span><input type="checkbox" checked={settings.productModeration} onChange={setField('productModeration')} /></label>
                  <label><span><b>Buyer source downloads</b><small>Allow paid buyers to download product packages</small></span><input type="checkbox" checked={settings.buyerDownloads} onChange={setField('buyerDownloads')} /></label>
                </div>
              </section>
            )}

            {activeSection === 'payments' && (
              <section className="panel settings-card">
                <div className="panel-heading"><div><p>PAYMENTS</p><h2>Commission & payout</h2></div></div>
                <div className="settings-fields form-grid">
                  <label>Platform commission (%)<input type="number" min="0" max="100" step="0.01" value={settings.commission} onChange={setField('commission')} required /></label>
                  <label>Payout schedule<select value={settings.payoutSchedule} onChange={setField('payoutSchedule')}><option>Weekly</option><option>Every 2 weeks</option><option>Monthly</option></select></label>
                  <label>Seller payout mode<select value={settings.payoutMode} onChange={setField('payoutMode')}><option value="manual">Manual approval</option><option value="automatic">Automatic after schedule</option></select></label>
                </div>
                <div className="toggle-list">
                  <label><span><b>Enable live Razorpay transfers and refunds</b><small>Live transfers and refunds move real funds. Test keys always remain in Test Mode.</small></span><input type="checkbox" checked={settings.liveTransfersEnabled} onChange={setField('liveTransfersEnabled')} /></label>
                  <label><span><b>Payment alerts</b><small>Highlight failed, delayed, or review-required payment activity.</small></span><input type="checkbox" checked={settings.paymentAlertsEnabled} onChange={setField('paymentAlertsEnabled')} /></label>
                </div>
                <p className="admin-payout-notice"><strong>Commission destination:</strong> The platform’s primary Razorpay account. Commission stays in that account; Razorpay settles it to the configured bank account. Seller shares are transferred separately through Razorpay Route.</p>
                <p className="empty-state">Settings apply to new sales. Automatic payouts require a scheduled job to call the protected payout runner; verify the job is configured before enabling automatic mode. Historical sales keep their saved commission and schedule.</p>
              </section>
            )}
          </div>
        </div>
      )}
    </form>
  );
}
