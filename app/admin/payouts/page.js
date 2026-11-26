import FilterToolbar from '../../../components/FilterToolbar';

const payouts = [
  { seller:'Alex Kim', store:'Pixelcraft Studio', amount:'$2,984.20', method:'Bank account', date:'Nov 27, 2026', status:'Pending' },
  { seller:'Studio Nova', store:'Nova Digital', amount:'$1,840.00', method:'PayPal', date:'Nov 26, 2026', status:'Processing' },
  { seller:'Priya Rao', store:'Rao Interfaces', amount:'$640.80', method:'Bank account', date:'Nov 24, 2026', status:'Paid' },
  { seller:'Marcus Lee', store:'Northstar Apps', amount:'$1,120.50', method:'Bank account', date:'Nov 22, 2026', status:'Rejected' }
];

export default function AdminPayouts() {
  return (
    <section className="dashboard-main">
      <header className="dashboard-header"><div><p>PAYOUT CONTROL</p><h1>Seller payouts</h1></div><button className="primary-action">Process selected</button></header>
      <section className="metric-grid"><article><p>Pending payout</p><h2>$8,420</h2><span className="warning">12 requests</span></article><article><p>Processing</p><h2>$3,184</h2><span>4 transfers</span></article><article><p>Paid this month</p><h2>$46,820</h2><span className="positive">↗ 14.2%</span></article><article><p>Rejected</p><h2>$820</h2><span>3 requests</span></article></section>
      <section className="panel management-table">
        <FilterToolbar placeholder="Search payout or seller..." rowSelector=".payout-admin-row" searchLabel="Search payouts" options={["Pending","Processing","Paid","Rejected"]} optionLabel="All status" />
        <div className="payout-admin-head"><span>Seller</span><span>Amount</span><span>Method</span><span>Date</span><span>Status</span><span>Control</span></div>
        {payouts.map(payout=><div className="payout-admin-row" key={payout.seller}><span className="product-name"><i className="row-avatar">{payout.seller[0]}</i><b>{payout.seller}<small>{payout.store}</small></b></span><strong>{payout.amount}</strong><span>{payout.method}</span><span>{payout.date}</span><span className={payout.status==='Paid'?'status':payout.status==='Rejected'?'status suspended':'status review'}>{payout.status}</span><span className="row-actions"><button>Approve</button><button className="delete-action">Reject</button></span></div>)}
      </section>
    </section>
  );
}
