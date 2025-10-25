// /api/trigger.ts
// Requires web-push and @vercel/kv to be installed.
// This function needs to be deployed as a Vercel Serverless Function
// and triggered by a Vercel Cron Job.

import { kv } from '@vercel/kv';
import webpush from 'web-push';

export const config = {
  runtime: 'nodejs',
};

// Configure web-push with VAPID details
if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
  webpush.setVapidDetails(
    'mailto:your-email@example.com', // Replace with your email
    process.env.VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY
  );
}

export default async function handler(req: any, res: any) {
  // Protect the endpoint with a secret
  const cronSecret = req.query.secret;
  if (cronSecret !== process.env.CRON_SECRET) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  
  if (!process.env.VAPID_PUBLIC_KEY || !process.env.VAPID_PRIVATE_KEY) {
      console.error('VAPID keys not configured');
      return res.status(500).json({ error: 'VAPID keys not configured on the server.'});
  }

  try {
    const keys = await kv.keys('subscription:*');
    if (keys.length === 0) {
      return res.status(200).json({ message: 'No subscriptions to process.' });
    }

    const now = new Date();
    let sentCount = 0;

    for (const key of keys) {
      const dataStr = await kv.get<string>(key);
      if (!dataStr) continue;

      const { subscription, targetTime } = JSON.parse(dataStr);
      const targetDate = new Date(targetTime);

      if (targetDate <= now) {
        try {
          // Send notification
          await webpush.sendNotification(
            subscription,
            JSON.stringify({
              title: 'Hola Mundo!',
              body: 'Your scheduled time has arrived.',
            })
          );
          sentCount++;
        } catch (error: any) {
          // If subscription is expired or invalid (410), delete it
          if (error.statusCode === 410) {
            console.log(`Subscription expired for ${key}, deleting.`);
          } else {
            console.error(`Failed to send notification for ${key}:`, error);
          }
        } finally {
            // Delete the key after processing (whether successful or not)
            await kv.del(key);
        }
      }
    }

    res.status(200).json({ message: `Processed subscriptions. Sent ${sentCount} notifications.` });
  } catch (error) {
    console.error('Error processing subscriptions:', error);
    res.status(500).json({ error: 'Failed to process subscriptions.' });
  }
}
