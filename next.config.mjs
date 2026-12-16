/** @type {import('next').NextConfig} */
export default {
  experimental: { serverActions: { bodySizeLimit: '2mb' } },
  // Ship the blank agreement PDFs with the server code that serves them.
  outputFileTracingIncludes: { '/api/agreement/[token]/[file]': ['./private/agreements/**'], '/f/[token]': ['./private/agreements/**'], '/api/submit/[token]': ['./private/agreements/**'] },
  async headers() {
    return [{ source: '/:path*', headers: [
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'no-referrer' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
      { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
    ] }];
  },
};
