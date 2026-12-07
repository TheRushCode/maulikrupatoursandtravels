import { FormEvent, useState } from 'react';
import { storageService } from '../services/storageService';

export function BookingTracking() {
  const [code, setCode] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  async function submit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setMessage('');
    try {
      const trip = await storageService.trackBooking(code.trim());
      setMessage(trip.vehicleName + ' · ' + trip.startDate + ' to ' + trip.returnDate + ' · ' + trip.status);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Tracking unavailable.');
    } finally {
      setLoading(false);
    }
  }
  return <section id="tracking" className="max-w-2xl mx-auto p-6">
    <h2 className="text-2xl font-bold">Track your booking</h2>
    <form onSubmit={submit} className="grid gap-3 my-4">
      <label htmlFor="tracking-code">Private code from your booking confirmation</label>
      <input id="tracking-code" required value={code} disabled={loading} onChange={e => setCode(e.target.value)}
        className="border rounded-lg p-3" autoComplete="off" />
      <button disabled={loading} className="rounded-lg bg-accent text-accent-foreground p-3">
        {loading ? 'Checking…' : 'Check booking status'}
      </button>
    </form>
    <p role="status">{message}</p>
  </section>;
}
