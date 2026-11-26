export default function AdminSettings() {
  return (
    <section className="dashboard-main">
      <header className="dashboard-header"><div><p>PLATFORM SETTINGS</p><h1>Administrator settings</h1></div><button className="primary-action">Save changes</button></header>
      <div className="settings-layout">
        <aside className="settings-menu panel"><button className="active">General</button><button>Marketplace</button><button>Payments</button><button>Notifications</button><button>Security</button></aside>
        <div className="settings-content">
          <section className="panel settings-card"><div className="panel-heading"><div><p>GENERAL</p><h2>Marketplace information</h2></div></div><div className="settings-fields"><label>Platform name<input defaultValue="Vendo Marketplace" /></label><label>Support email<input defaultValue="support@vendo.com" /></label><label>Contact address<input defaultValue="hello@vendo.com" /></label></div></section>
          <section className="panel settings-card"><div className="panel-heading"><div><p>SELLER POLICY</p><h2>Marketplace rules</h2></div></div><div className="toggle-list"><label><span><b>Seller approval</b><small>Require admin approval before new sellers publish</small></span><input type="checkbox" defaultChecked /></label><label><span><b>Product moderation</b><small>Review every product before it appears publicly</small></span><input type="checkbox" defaultChecked /></label><label><span><b>Buyer source downloads</b><small>Allow secure download access after payment</small></span><input type="checkbox" defaultChecked /></label></div></section>
          <section className="panel settings-card"><div className="panel-heading"><div><p>PAYMENTS</p><h2>Commission & payout</h2></div></div><div className="settings-fields form-grid"><label>Platform commission (%)<input type="number" defaultValue="20" /></label><label>Payout schedule<select defaultValue="Weekly"><option>Weekly</option><option>Every 2 weeks</option><option>Monthly</option></select></label></div></section>
        </div>
      </div>
    </section>
  );
}
