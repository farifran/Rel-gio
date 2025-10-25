// /api/vapid.ts
// This function needs to be deployed as a Vercel Serverless Function.

export const config = {
  runtime: 'edge',
};

export default async function handler(req: Request) {
  if (!process.env.VAPID_PUBLIC_KEY) {
    return new Response(JSON.stringify({ error: 'VAPID public key not configured.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  return new Response(JSON.stringify({ publicKey: process.env.VAPID_PUBLIC_KEY }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}
