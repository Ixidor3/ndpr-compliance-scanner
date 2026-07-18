const cheerio = require('cheerio');

/**
 * Check: Do Set-Cookie headers use Secure, HttpOnly, and SameSite flags?
 * Maps to: NDPA 2023 s.24 / NDPR 2019 Art.2.6 (security safeguards)
 */
function checkCookieFlags(pageResult) {
    const { headers, ok } = pageResult;

    if (!ok) {
        return {
            id: 'cookies-flags',
            category: 'Cookie & Session Handling',
            status: 'unknown',
            evidence: `Could not connect to the site: ${pageResult.error}`,
            recommendation: 'Verify the URL is reachable and the server is online.',
            weight: 2
        };
    }

    const rawCookies = headers['set-cookie'];

    if (!rawCookies || rawCookies.length === 0) {
        return {
            id: 'cookies-flags',
            category: 'Cookie & Session Handling',
            status: 'unknown',
            evidence: 'No Set-Cookie headers were observed on this request (cookies may be set later via JavaScript, which this scanner cannot detect).',
            recommendation: 'Manually check cookies set after login or on other pages, since this scan only covers the landing page\'s initial response.',
            weight: 2
        };
    }

    const issues = [];
    rawCookies.forEach(cookieStr => {
        const lower = cookieStr.toLowerCase();
        const nameGuess = cookieStr.split('=')[0];
        const missing = [];
        if (!lower.includes('secure')) missing.push('Secure');
        if (!lower.includes('httponly')) missing.push('HttpOnly');
        if (!lower.includes('samesite')) missing.push('SameSite');
        if (missing.length > 0) {
            issues.push(`"${nameGuess}" missing: ${missing.join(', ')}`);
        }
    });

    if (issues.length === 0) {
        return {
            id: 'cookies-flags',
            category: 'Cookie & Session Handling',
            status: 'pass',
            evidence: `All ${rawCookies.length} cookie(s) observed include Secure, HttpOnly, and SameSite flags.`,
            recommendation: 'None — this is compliant behaviour.',
            weight: 2
        };
    }

    return {
        id: 'cookies-flags',
        category: 'Cookie & Session Handling',
        status: issues.length === rawCookies.length ? 'fail' : 'partial',
        evidence: `Cookie flag issues found: ${issues.join('; ')}.`,
        recommendation: 'Set Secure, HttpOnly, and SameSite attributes on all cookies, especially session/auth cookies, to prevent theft and CSRF.',
        weight: 2
    };
}

/**
 * Check: Is there evidence of a cookie consent banner/mechanism?
 * Maps to: NDPA 2023 s.25 / NDPR 2019 Art.2.2 (lawful basis / consent)
 */
function checkCookieConsentBanner(pageResult) {
    const { html, ok } = pageResult;

    if (!ok) {
        return {
            id: 'cookies-consent-banner',
            category: 'Cookie & Session Handling',
            status: 'unknown',
            evidence: `Could not connect to the site: ${pageResult.error}`,
            recommendation: 'Verify the URL is reachable and the server is online.',
            weight: 2
        };
    }

    const $ = cheerio.load(html);
    const bodyText = $('body').text().toLowerCase();
    const htmlLower = html.toLowerCase();

    const textSignals = ['we use cookies', 'this site uses cookies', 'cookie consent', 'accept cookies', 'manage cookies', 'cookie preferences'];
    const vendorSignals = ['cookieconsent', 'cookiebot', 'onetrust', 'cookieyes', 'termly', 'cookie-notice', 'gdpr-cookie'];

    const matchedText = textSignals.find(sig => bodyText.includes(sig));
    const matchedVendor = vendorSignals.find(sig => htmlLower.includes(sig));

    if (matchedText || matchedVendor) {
        return {
            id: 'cookies-consent-banner',
            category: 'Cookie & Session Handling',
            status: 'pass',
            evidence: matchedVendor
                ? `Detected a known cookie consent tool/script reference: "${matchedVendor}".`
                : `Detected consent-related text on the page: "${matchedText}".`,
            recommendation: 'Confirm the banner actually blocks non-essential cookies until consent is given, not just displays a notice.',
            weight: 2
        };
    }

    return {
        id: 'cookies-consent-banner',
        category: 'Cookie & Session Handling',
        status: 'fail',
        evidence: 'No cookie consent banner, notice text, or known consent-management vendor script was detected in the page HTML.',
        recommendation: 'Implement a cookie consent banner that requests permission before setting non-essential cookies, per NDPA 2023 lawful basis requirements.',
        weight: 2
    };
}

module.exports = { checkCookieFlags, checkCookieConsentBanner };