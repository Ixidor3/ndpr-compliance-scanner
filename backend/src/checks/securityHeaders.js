/**
 * Check: Is the Strict-Transport-Security (HSTS) header present?
 * Maps to: NDPA 2023 s.24 / NDPR 2019 Art.2.6 (security safeguards)
 */
function checkHSTS(pageResult) {
    const { headers, ok, finalUrl } = pageResult;

    if (!ok) {
        return {
            id: 'headers-hsts',
            category: 'Security Headers',
            status: 'unknown',
            evidence: `Could not connect to the site: ${pageResult.error}`,
            recommendation: 'Verify the URL is reachable and the server is online.',
            weight: 2
        };
    }

    const hstsValue = headers['strict-transport-security'];

    if (!finalUrl.startsWith('https://')) {
        return {
            id: 'headers-hsts',
            category: 'Security Headers',
            status: 'fail',
            evidence: 'Site is not served over HTTPS, so HSTS cannot apply.',
            recommendation: 'Enable HTTPS first, then add the Strict-Transport-Security header.',
            weight: 2
        };
    }

    if (!hstsValue) {
        return {
            id: 'headers-hsts',
            category: 'Security Headers',
            status: 'fail',
            evidence: 'No Strict-Transport-Security header was found in the response.',
            recommendation: 'Add "Strict-Transport-Security: max-age=31536000; includeSubDomains" to server responses.',
            weight: 2
        };
    }

    const maxAgeMatch = hstsValue.match(/max-age=(\d+)/i);
    const maxAge = maxAgeMatch ? parseInt(maxAgeMatch[1], 10) : 0;

    if (maxAge >= 15768000) {
        return {
            id: 'headers-hsts',
            category: 'Security Headers',
            status: 'pass',
            evidence: `HSTS header present with adequate max-age (${hstsValue}).`,
            recommendation: 'None — this is compliant behaviour.',
            weight: 2
        };
    }

    return {
        id: 'headers-hsts',
        category: 'Security Headers',
        status: 'partial',
        evidence: `HSTS header present but max-age is low or missing (${hstsValue}).`,
        recommendation: 'Increase max-age to at least 15768000 seconds (~6 months), ideally 31536000 (1 year).',
        weight: 2
    };
}

/**
 * Check: Is a Content-Security-Policy header present?
 * Maps to: NDPA 2023 s.24 / NDPR 2019 Art.2.6 (security safeguards)
 */
function checkCSP(pageResult) {
    const { headers, ok } = pageResult;

    if (!ok) {
        return {
            id: 'headers-csp',
            category: 'Security Headers',
            status: 'unknown',
            evidence: `Could not connect to the site: ${pageResult.error}`,
            recommendation: 'Verify the URL is reachable and the server is online.',
            weight: 2
        };
    }

    const csp = headers['content-security-policy'];

    if (!csp) {
        return {
            id: 'headers-csp',
            category: 'Security Headers',
            status: 'fail',
            evidence: 'No Content-Security-Policy header was found in the response.',
            recommendation: 'Add a Content-Security-Policy header to restrict which scripts/resources can load, reducing XSS and data-exfiltration risk.',
            weight: 2
        };
    }

    return {
        id: 'headers-csp',
        category: 'Security Headers',
        status: 'pass',
        evidence: `Content-Security-Policy header present: ${csp.slice(0, 120)}${csp.length > 120 ? '...' : ''}`,
        recommendation: 'None — verify the policy is reasonably restrictive (avoid overly permissive directives like unsafe-inline or *).',
        weight: 2
    };
}

/**
 * Check: Is the X-Content-Type-Options header set to "nosniff"?
 */
function checkXContentTypeOptions(pageResult) {
    const { headers, ok } = pageResult;

    if (!ok) {
        return {
            id: 'headers-xcto',
            category: 'Security Headers',
            status: 'unknown',
            evidence: `Could not connect to the site: ${pageResult.error}`,
            recommendation: 'Verify the URL is reachable and the server is online.',
            weight: 1
        };
    }

    const value = (headers['x-content-type-options'] || '').toLowerCase();

    if (value === 'nosniff') {
        return {
            id: 'headers-xcto',
            category: 'Security Headers',
            status: 'pass',
            evidence: 'X-Content-Type-Options: nosniff is present.',
            recommendation: 'None — this is compliant behaviour.',
            weight: 1
        };
    }

    return {
        id: 'headers-xcto',
        category: 'Security Headers',
        status: 'fail',
        evidence: 'X-Content-Type-Options header is missing or not set to "nosniff".',
        recommendation: 'Add "X-Content-Type-Options: nosniff" to prevent MIME-type sniffing attacks.',
        weight: 1
    };
}

/**
 * Check: Is clickjacking protection present, via X-Frame-Options
 * or CSP's frame-ancestors directive?
 */
function checkClickjackingProtection(pageResult) {
    const { headers, ok } = pageResult;

    if (!ok) {
        return {
            id: 'headers-clickjacking',
            category: 'Security Headers',
            status: 'unknown',
            evidence: `Could not connect to the site: ${pageResult.error}`,
            recommendation: 'Verify the URL is reachable and the server is online.',
            weight: 2
        };
    }

    const xfo = (headers['x-frame-options'] || '').toLowerCase();
    const csp = headers['content-security-policy'] || '';
    const hasFrameAncestors = /frame-ancestors/i.test(csp);

    if (xfo === 'deny' || xfo === 'sameorigin' || hasFrameAncestors) {
        return {
            id: 'headers-clickjacking',
            category: 'Security Headers',
            status: 'pass',
            evidence: xfo
                ? `X-Frame-Options: ${xfo} is present.`
                : 'CSP frame-ancestors directive provides clickjacking protection.',
            recommendation: 'None — this is compliant behaviour.',
            weight: 2
        };
    }

    return {
        id: 'headers-clickjacking',
        category: 'Security Headers',
        status: 'fail',
        evidence: 'Neither X-Frame-Options nor a CSP frame-ancestors directive was found.',
        recommendation: 'Add "X-Frame-Options: SAMEORIGIN" or a CSP frame-ancestors directive to prevent clickjacking.',
        weight: 2
    };
}

/**
 * Check: Is a Referrer-Policy header present and reasonably strict?
 */
function checkReferrerPolicy(pageResult) {
    const { headers, ok } = pageResult;

    if (!ok) {
        return {
            id: 'headers-referrer-policy',
            category: 'Security Headers',
            status: 'unknown',
            evidence: `Could not connect to the site: ${pageResult.error}`,
            recommendation: 'Verify the URL is reachable and the server is online.',
            weight: 1
        };
    }

    const value = (headers['referrer-policy'] || '').toLowerCase().trim();
    const weakValues = ['unsafe-url', 'no-referrer-when-downgrade'];

    if (!value) {
        return {
            id: 'headers-referrer-policy',
            category: 'Security Headers',
            status: 'fail',
            evidence: 'No Referrer-Policy header was found in the response.',
            recommendation: 'Add "Referrer-Policy: strict-origin-when-cross-origin" (or stricter) to limit referrer data leakage.',
            weight: 1
        };
    }

    if (weakValues.includes(value)) {
        return {
            id: 'headers-referrer-policy',
            category: 'Security Headers',
            status: 'partial',
            evidence: `Referrer-Policy is set but weak: "${value}".`,
            recommendation: 'Use a stricter value such as "strict-origin-when-cross-origin" or "no-referrer".',
            weight: 1
        };
    }

    return {
        id: 'headers-referrer-policy',
        category: 'Security Headers',
        status: 'pass',
        evidence: `Referrer-Policy present and reasonably strict: "${value}".`,
        recommendation: 'None — this is compliant behaviour.',
        weight: 1
    };
}

module.exports = {
    checkHSTS,
    checkCSP,
    checkXContentTypeOptions,
    checkClickjackingProtection,
    checkReferrerPolicy
};