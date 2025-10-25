// /api/subscribe.ts
// Requires @vercel/kv to be installed.
// This function needs to be deployed as a Vercel Serverless Function.

import { kv } from '@vercel/kv';
import { randomUUID } from 'crypto';

export const config = {
  runtime: 'nodejs',
};

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const { subscription, targetTime } = req.body;

  if (!subscription || !targetTime) {
    return res.status(400).json({ error: 'Missing subscription or targetTime.' });
  }
  
  try {
    const id = randomUUID();
    // Store the subscription data with a unique ID in Vercel KV
    // The value is a JSON string containing both subscription and target time.
    await kv.set(
      `subscription:${id}`,
      JSON.stringify({ subscription, targetTime })
    );

    res.status(201).json({ message: 'Subscription saved.' });
  } catch (error) {
    console.error('Error saving subscription to KV:', error);
    res.status(500).json({ error: 'Failed to save subscription.' });
  }
}
