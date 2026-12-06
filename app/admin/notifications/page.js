'use client';

import { useState } from 'react';

const AUDIENCES = [
  { value: 'buyer', label: 'Buyers' },
  { value: 'seller', label: 'Sellers' },
  { value: 'admin', label: 'Administrators' },
];

export default function AdminNotifications() {
  const [request, setRequest] = useState('');
  const [audiences, setAudiences] = useState(AUDIENCES.map(({ value }) => value));
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [working, setWorking] = useState(false);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');

  function toggleAudience(value) {
    setAudiences((current) => current.includes(value)
      ? current.filter((audience) => audience !== value)
      : [...current, value]);
  }

  async function draftWithGemini() {
    setWorking(true);
    setError('');
    setStatus('');
    try {
      const response = await fetch('/api/admin/notifications/draft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ request, title, message, audiences }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to draft notification.');
      setTitle(result.draft.title);
      setMessage(result.draft.message);
      setStatus('Draft generated. Review and edit it before sending.');
    } catch (draftError) {
      setError(draftError.message || 'Unable to draft notification.');
    } finally {
      setWorking(false);
    }
  }

  async function sendAnnouncement() {
    if (!window.confirm(`Send this notification to all active ${audiences.join(', ')} accounts? This cannot be undone.`)) return;

    setWorking(true);
    setError('');
    setStatus('');
    try {
      const response = await fetch('/api/admin/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, message, audiences }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to send announcement.');
      setStatus(`Sent to ${result.data.recipientCount} active account${result.data.recipientCount === 1 ? '' : 's'}.`);
    } catch (sendError) {
      setError(sendError.message || 'Unable to send announcement.');
    } finally {
      setWorking(false);
    }
  }

  return (
    <section className="dashboard-main">
      <header className="dashboard-header">
        <div><p>ADMIN CONTROL</p><h1>Notification assistant</h1></div>
      </header>

      <section className="panel admin-notification-composer">
        <div className="panel-heading">
          <div><p>GEMINI DRAFTING</p><h2>Prepare an announcement</h2></div>
        </div>
        <div className="admin-notification-content">
          <p className="admin-notification-safety">Gemini drafts copy only. Review and edit the title and message; nothing is sent until you confirm. Gemini receives only the prompt, draft text, and selected audience labels—not existing user notifications, account records, or recipient lists.</p>
          <label className="admin-notification-label">
            What should the notification say?
            <textarea value={request} onChange={(event) => setRequest(event.target.value)} maxLength={600} rows={3} placeholder="Example: Tell sellers we will perform scheduled maintenance on the product upload page tomorrow." />
          </label>

          <fieldset className="admin-notification-audiences">
            <legend>Recipients</legend>
            {AUDIENCES.map((audience) => (
              <label key={audience.value}>
                <input type="checkbox" checked={audiences.includes(audience.value)} onChange={() => toggleAudience(audience.value)} />
                {audience.label}
              </label>
            ))}
          </fieldset>

          <div className="admin-notification-actions">
            <button className="secondary-action" type="button" onClick={draftWithGemini} disabled={working || !audiences.length || (!request.trim() && !title.trim() && !message.trim())}>
              {working ? 'Working…' : 'Draft / rewrite with Gemini'}
            </button>
          </div>

          <div className="admin-notification-draft">
            <label className="admin-notification-label">
              <span className="admin-notification-field-heading">Title <small>{title.length}/120</small></span>
              <input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={120} placeholder="Notification title" />
            </label>
            <label className="admin-notification-label">
              <span className="admin-notification-field-heading">Message <small>{message.length}/300</small></span>
              <textarea value={message} onChange={(event) => setMessage(event.target.value)} maxLength={300} rows={4} placeholder="Review and edit the notification message before sending." />
            </label>
          </div>

          {error && <p className="auth-error" role="alert">{error}</p>}
          {status && <p className="admin-notification-status" role="status">{status}</p>}
          <button className="primary-action admin-notification-send" type="button" onClick={sendAnnouncement} disabled={working || !audiences.length || !title.trim() || !message.trim()}>
            {working ? 'Please wait…' : 'Review and send to selected groups'}
          </button>
        </div>
      </section>
    </section>
  );
}
