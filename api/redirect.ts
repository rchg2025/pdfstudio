import type { VercelRequest, VercelResponse } from '@vercel/node';
import { resolveShortlinkRedirect } from './_lib/shortlink.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const alias = (req.query?.alias as string || (req as any).params?.alias || '').trim();

  if (!alias) {
    return res.redirect(302, '/');
  }

  try {
    const handled = await resolveShortlinkRedirect(req, res, alias);
    if (!handled) {
      return res.status(404).send('Not Found');
    }
  } catch (error) {
    console.error('Database error during redirect:', error);
    return res.status(500).send('Server Error');
  }
}

