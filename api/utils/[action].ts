import type { VercelRequest, VercelResponse } from '@vercel/node';
import statsHandler from './_stats.js';
import shortenHandler from './_shorten.js';
import proxyImageHandler from './_proxy-image.js';
import googleConfigHandler from './_google.js';
import indexSitemapHandler from './_index-sitemap.js';
import myAppsHandler from './_my-apps.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const action = req.query?.action || (req as any).params?.action;

  try {
    switch (action) {
      case 'stats':
        return await statsHandler(req, res);
      case 'shorten':
        return await shortenHandler(req, res);
      case 'proxy-image':
        return await proxyImageHandler(req, res);
      case 'google':
        return await googleConfigHandler(req, res);
      case 'index-sitemap':
        return await indexSitemapHandler(req, res);
      case 'my-apps':
        return await myAppsHandler(req, res);
      default:
        return res.status(404).json({ message: 'API Route Not Found' });
    }
  } catch (error: any) {
    console.error('Utils API Error:', error);
    return res.status(500).json({ message: 'Lỗi máy chủ', error: error.message });
  }
}
