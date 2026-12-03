'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { formatCurrency } from '../../../lib/currency';

export default function OrderConfirmed() {
  const [order,setOrder]=useState(null);
  const [message,setMessage]=useState('Confirming payment…');

  useEffect(()=>{
    const razorpayOrderId=new URLSearchParams(window.location.search).get('razorpay_order_id');
    if(!razorpayOrderId){setMessage('A checkout order was not provided.');return;}
    let cancelled=false;
    let attempts=0;
    let timer;

    async function checkPayment(){
      try{
        const response=await fetch(`/api/orders?razorpay_order_id=${encodeURIComponent(razorpayOrderId)}`);
        const result=await response.json();
        if(!response.ok)throw new Error(result.error||'Unable to verify payment.');
        const currentOrder=result.data[0];
        if(currentOrder?.status==='paid'){
          if(!cancelled)setOrder(currentOrder);
          return;
        }
        attempts+=1;
        if(attempts<10&&!cancelled)timer=setTimeout(checkPayment,1500);
        else if(!cancelled)setMessage('Payment is still processing. Check your purchases in a moment.');
      }catch(error){
        if(!cancelled)setMessage(error.message||'Unable to verify payment.');
      }
    }

    checkPayment();
    return ()=>{cancelled=true;clearTimeout(timer);};
  },[]);

  return (
    <main className="result-shell"><section className="order-result">
      <div className={`result-icon ${order?'success':'pending'}`}>{order?'✓':'…'}</div>
      <p className="overline">{order?'PAYMENT SUCCESSFUL':'PAYMENT STATUS'}</p>
      <h1>{order?'Your order is confirmed.':'Confirming your order'}</h1>
      <p>{order?'Your purchase is ready in your buyer library.':message}</p>
      {order&&<div className="result-order"><span>Order number</span><strong>#{order.id.slice(-8).toUpperCase()}</strong><span>Paid amount</span><strong>{formatCurrency(order.amount,order.currency)}</strong></div>}
      <div className="result-actions"><Link className="buy-button" href="/buyer/downloads">View downloads</Link><Link className="cart-button" href="/buyer/purchases">View purchases</Link></div>
    </section></main>
  );
}
