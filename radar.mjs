#!/usr/bin/env node
/**
 * NV Prospect Radar — Zero-Dependency Prospect Tech & Conversion Auditor
 * Usage: node radar.mjs <https://domain.com>
 */

const target = process.argv[2];
if (!target) {
  console.error('Usage: node radar.mjs <https://domain.com>');
  process.exit(1);
}

const url = target.startsWith('http') ? target : `https://${target}`;

async function audit(u) {
  const t0 = performance.now();
  const res = await fetch(u, {
    redirect: 'follow',
    headers: { 'User-Agent': 'NV-Prospect-Radar/1.0' }
  });
  const html = await res.text();
  const ttfbMs = Math.round(performance.now() - t0);

  const checks = {
    wordpress: /wp-content|wp-includes/i.test(html),
    woocommerce: /woocommerce|wc-ajax/i.test(html),
    shopify: /cdn\.shopify\.com|Shopify\.theme/i.test(html),
    elementor: /elementor/i.test(html),
    divi: /et-db|Divi/i.test(html),
    wpbakery: /js_composer|vc_row/i.test(html),
    hasWhatsApp: /wa\.me\/|api\.whatsapp\.com/i.test(html),
    hasPixel: /fbq\(|connect\.facebook\.net/i.test(html),
    hasGA: /googletagmanager\.com|gtag\(/i.test(html),
    hsts: Boolean(res.headers.get('strict-transport-security')),
    xfo: Boolean(res.headers.get('x-frame-options')),
    csp: Boolean(res.headers.get('content-security-policy')),
  };

  const gaps = [];
  if (ttfbMs > 1200) gaps.push(`Slow response (${ttfbMs} ms)`);
  if (checks.elementor || checks.divi || checks.wpbakery) gaps.push('Heavy page builder detected (migration opportunity)');
  if (!checks.hasWhatsApp) gaps.push('No direct WhatsApp conversion funnel detected');
  if (!checks.hasPixel && !checks.hasGA) gaps.push('No tracking pixel / analytics detected');
  if (!checks.hsts || !checks.xfo) gaps.push('Missing basic HTTP security headers');

  console.log('\n=== NV PROSPECT RADAR ===');
  console.log(`Target   : ${res.url}`);
  console.log(`Status   : HTTP ${res.status} (${ttfbMs} ms, ${(html.length / 1024).toFixed(1)} KB HTML)`);
  console.log(`Stack    : ${[
    checks.wordpress && 'WordPress',
    checks.woocommerce && 'WooCommerce',
    checks.shopify && 'Shopify',
    checks.elementor && 'Elementor',
    checks.divi && 'Divi',
    checks.wpbakery && 'WPBakery'
  ].filter(Boolean).join(', ') || 'Custom / Static'}`);
  console.log(`Tracking : WA=${checks.hasWhatsApp ? 'YES' : 'NO'} | Pixel=${checks.hasPixel ? 'YES' : 'NO'} | GA=${checks.hasGA ? 'YES' : 'NO'}`);
  console.log(`Security : HSTS=${checks.hsts ? 'YES' : 'NO'} | X-Frame=${checks.xfo ? 'YES' : 'NO'} | CSP=${checks.csp ? 'YES' : 'NO'}`);
  console.log('\nOpportunities / Gaps:');
  if (gaps.length === 0) {
    console.log('  - Clean baseline! Pitch AI automation / Voice WhatsApp.');
  } else {
    gaps.forEach(g => console.log(`  - ${g}`));
  }
  console.log('');
}

audit(url).catch(err => {
  console.error('Audit failed:', err.message);
  process.exit(1);
});
