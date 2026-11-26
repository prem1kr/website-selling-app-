export default function SellerPayouts() {
  const payouts = [
    { date: 'Nov 20, 2026', amount: '$4,280.40', period: 'Nov 13 – Nov 19', status: 'Paid' },
    { date: 'Nov 13, 2026', amount: '$3,821.18', period: 'Nov 06 – Nov 12', status: 'Paid' },
    { date: 'Nov 06, 2026', amount: '$5,104.72', period: 'Oct 30 – Nov 05', status: 'Paid' }
  ];

  return (
    <section className="dashboard-main">
      <header className="dashboard-header"><div><p>FINANCES</p><h1>Payouts</h1></div><button className="secondary-action">Payment settings</button></header>
      <section className="payout-overview">
        <article className="payout-balance"><p>Available balance</p><h2>$2,984.20</h2><button className="primary-action">Request payout</button><span>Next automatic payout: Nov 27</span></article>
        <article className="panel payout-stat"><p>Pending clearance</p><h2>$1,247.80</h2><span>Orders awaiting completion</span></article>
        <article className="panel payout-stat"><p>Lifetime earnings</p><h2>$18,429</h2><span>After marketplace fees</span></article>
      </section>
      <section className="panel seller-table-panel"><div className="panel-heading"><div><p>TRANSFER HISTORY</p><h2>Recent payouts</h2></div><button>Download report</button></div>
        <div className="payout-head"><span>Payout date</span><span>Period</span><span>Amount</span><span>Status</span></div>
        {payouts.map(payout => <div className="payout-row" key={payout.date}><span>{payout.date}</span><span>{payout.period}</span><strong>{payout.amount}</strong><span className="status">{payout.status}</span></div>)}
      </section>
    </section>
  );
}
