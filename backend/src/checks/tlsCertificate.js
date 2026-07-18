const { inspectCertificateFromUrl } = require('../utils/tlsInspect');

/**
 * Check: Is the TLS certificate valid (not expired, trusted chain)?
 * Maps to: NDPA 2023 s.24 / NDPR 2019 Art.2.6 (security safeguards)
 *
 * Note: this is async and needs its own network call (separate from the
 * page fetch), since certificate details aren't exposed through axios.
 */
async function checkTLSCertificate(pageResult) {
    const { finalUrl, ok } = pageResult;

    if (!ok || !finalUrl || !finalUrl.startsWith('https://')) {
        return {
            id: 'transport-tls-cert',
            category: 'Transport Security',
            status: finalUrl && !finalUrl.startsWith('https://') ? 'fail' : 'unknown',
            evidence: finalUrl && !finalUrl.startsWith('https://')
                ? 'Site is not served over HTTPS, so there is no certificate to inspect.'
                : `Could not connect to the site: ${pageResult.error}`,
            recommendation: 'Enable HTTPS with a valid certificate.',
            weight: 3
        };
    }

    const certResult = await inspectCertificateFromUrl(finalUrl);

    if (!certResult.ok) {
        return {
            id: 'transport-tls-cert',
            category: 'Transport Security',
            status: 'unknown',
            evidence: `Could not inspect TLS certificate: ${certResult.error}`,
            recommendation: 'Manually verify the certificate using a browser or a tool like SSL Labs.',
            weight: 3
        };
    }

    const now = new Date();
    const validTo = new Date(certResult.validTo);
    const daysUntilExpiry = Math.round((validTo - now) / (1000 * 60 * 60 * 24));

    if (!certResult.authorized) {
        return {
            id: 'transport-tls-cert',
            category: 'Transport Security',
            status: 'fail',
            evidence: `Certificate is not trusted by standard CAs: ${certResult.authorizationError || 'unknown reason'}. Issued by: ${certResult.issuer}.`,
            recommendation: 'Install a certificate from a trusted, publicly-recognised Certificate Authority.',
            weight: 3
        };
    }

    if (daysUntilExpiry < 0) {
        return {
            id: 'transport-tls-cert',
            category: 'Transport Security',
            status: 'fail',
            evidence: `Certificate expired on ${certResult.validTo}.`,
            recommendation: 'Renew the TLS certificate immediately.',
            weight: 3
        };
    }

    if (daysUntilExpiry < 30) {
        return {
            id: 'transport-tls-cert',
            category: 'Transport Security',
            status: 'partial',
            evidence: `Certificate is valid but expires soon (${daysUntilExpiry} days remaining, on ${certResult.validTo}). Issued by: ${certResult.issuer}.`,
            recommendation: 'Renew the certificate before it expires to avoid a service interruption.',
            weight: 3
        };
    }

    return {
        id: 'transport-tls-cert',
        category: 'Transport Security',
        status: 'pass',
        evidence: `Certificate is valid and trusted, expiring ${certResult.validTo} (${daysUntilExpiry} days remaining). Issued by: ${certResult.issuer}.`,
        recommendation: 'None — this is compliant behaviour.',
        weight: 3
    };
}

module.exports = { checkTLSCertificate };