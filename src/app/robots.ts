import type { MetadataRoute } from 'next';
import { SITE } from '@/lib/site';

export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', disallow: ['/admin', '/api', '/confirmar', '/perfil'] }, sitemap: `${SITE.url}/sitemap.xml` };
}
