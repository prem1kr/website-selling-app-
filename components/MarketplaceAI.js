'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { formatCurrency } from '../lib/currency';

const STARTERS = [
  'Best website for a small business',
  'Mobile app with source code',
  'Affordable dashboard template',
];

export default function MarketplaceAI() {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState([
    { role: 'assistant', text: 'Hi! I’m codeVALT AI. Ask me about the marketplace, a product’s details, or what you’re looking for.' },
  ]);
  const [sending, setSending] = useState(false);
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);

  async function send(text) {
    const question = String(text || message).trim();
    if (!question || sending) return;
    setMessage('');
    setMessages((current) => [...current, { role: 'user', text: question }, { role: 'assistant', text: 'Searching the marketplace…', loading: true }]);
    setSending(true);

    try {
      const response = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: question,
          history: messages.filter((entry) => !entry.loading).slice(-8).map((entry) => ({
            role: entry.role,
            text: entry.text,
            productIds: entry.products?.map((product) => product.id) || [],
          })),
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to use marketplace AI.');
      setMessages((current) => [
        ...current.filter((entry) => !entry.loading),
        { role: 'assistant', text: result.answer, products: result.products || [] },
      ]);
    } catch (error) {
      setMessages((current) => [
        ...current.filter((entry) => !entry.loading),
        { role: 'assistant', text: error instanceof TypeError
          ? 'I could not reach the chat service. Please check your connection and try again.'
          : error.message || 'Unable to use marketplace AI.' },
      ]);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className={`marketplace-ai ${open ? 'open' : ''}`} aria-label="codeVALT marketplace AI">
      {open && (
        <section className="ai-panel" role="dialog" aria-label="Chat with codeVALT AI">
          <header>
            <div><span className="ai-status-dot" /> <strong>codeVALT AI</strong><small>Website assistant</small></div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close AI assistant">×</button>
          </header>
          <div className="ai-messages">
            {messages.map((entry, index) => (
              <div className={`ai-message ${entry.role}`} key={`${entry.role}-${index}`}>
                <p>{entry.text}</p>
                {entry.products?.length > 0 && (
                  <div className="ai-product-results">
                    {entry.products.slice(0, 3).map((product) => (
                      <Link href={`/product/${product.id}`} key={product.id}>
                        <span>
                          <b>{product.title}</b>
                          <small>{product.category} · ★ {Number(product.rating || 0).toFixed(1)} ({product.reviewCount || 0})</small>
                          {product.description && <small className="ai-result-description">{product.description}</small>}
                          {product.tech?.length > 0 && <small className="ai-result-tech">Tech: {product.tech.slice(0, 4).join(', ')}</small>}
                        </span>
                        <strong>{formatCurrency(product.price, product.currency)}</strong>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {messages.length === 1 && (
              <div className="ai-starters">
                {STARTERS.map((starter) => <button type="button" key={starter} onClick={() => send(starter)}>{starter}</button>)}
              </div>
            )}
            <div ref={endRef} />
          </div>
          <form className="ai-compose" onSubmit={(event) => { event.preventDefault(); send(); }}>
            <input value={message} onChange={(event) => setMessage(event.target.value)} maxLength={500} placeholder="Ask for a product…" aria-label="Message codeVALT AI" />
            <button type="submit" disabled={sending || !message.trim()} aria-label="Send message">↑</button>
          </form>
        </section>
      )}
      {!open && <button className="ai-launcher" type="button" onClick={() => setOpen(true)} aria-label="Open codeVALT AI"><span>AI</span><b>Ask codeVALT</b></button>}
    </div>
  );
}
