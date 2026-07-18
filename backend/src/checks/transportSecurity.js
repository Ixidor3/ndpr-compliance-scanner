const cheerio = require('cheerio');

function checkHTTPS(pageResult) {
    const { finalUrl, redirectedToHttps, ok } = pageResult;

    if (!ok) {
        return {
            id: 'transport-https',
            category: 'Transport Security',
            status: 'unknown',
            evidence: `Could not connect to the site: ${pageResult.error}`,
            recommendation: 'Verify the URL is reachable and the server is online.',
            weight: 3
        };
    }

    const isHttps = finalUrl.startsWith('https://');

    if (isHttps && redirectedToHttps) {
        return {
            id: 'transport-https',
            category: 'Transport Security',
            status: 'pass',
            evidence: `Site was requested over HTTP and redirected to HTTPS (${finalUrl}).`,
            recommendation: 'None — this is compliant behaviour.',
            weight: 3
        };
    }

    if (isHttps) {
        return {
            id: 'transport-https',
            category: 'Transport Security',
            status: 'pass',
            evidence: `Site serves content over HTTPS (${finalUrl}).`,
            recommendation: 'Confirm HTTP requests are also redirected to HTTPS (not just that HTTPS works when requested directly).',
            weight: 3
        };
    }

    return {
        id: 'transport-https',
        category: 'Transport Security',
        status: 'fail',
        evidence: `Site was reachable over HTTP and did not redirect to HTTPS (final URL: ${finalUrl}).`,
        recommendation: 'Enforce HTTPS site-wide and configure automatic HTTP→HTTPS redirects.',
        weight: 3
    };
}


/**
 * Check: Does an HTTPS page load any resources (scripts, images, iframes)
 * over plain HTTP ("mixed content")? Browsers flag/block this, and it
 * undermines the security guarantees of HTTPS.
 * Maps to: NDPA 2023 s.24 / NDPR 2019 Art.2.6 (security safeguards)
 */
function checkMixedContent(pageResult) {
    const { html, ok, finalUrl } = pageResult;

    if (!ok) {
        return {
            id: 'transport-mixed-content',
            category: 'Transport Security',
            status: 'unknown',
            evidence: `Could not connect to the site: ${pageResult.error}`,
            recommendation: 'Verify the URL is reachable and the server is online.',
            weight: 1
        };
    }

    if (!finalUrl.startsWith('https://')) {
        return {
            id: 'transport-mixed-content',
            category: 'Transport Security',
            status: 'unknown',
            evidence: 'Site is not served over HTTPS, so mixed content does not apply.',
            recommendation: 'Enable HTTPS first.',
            weight: 1
        };
    }

    const $ = cheerio.load(html);
    const httpResources = [];

    $('script[src], img[src], link[href], iframe[src]').each((_, el) => {
        const src = $(el).attr('src') || $(el).attr('href');
        if (src && src.trim().toLowerCase().startsWith('http://')) {
            httpResources.push(src.trim());
        }
    });

    if (httpResources.length === 0) {
        return {
            id: 'transport-mixed-content',
            category: 'Transport Security',
            status: 'pass',
            evidence: 'No mixed content (HTTP resources loaded on an HTTPS page) detected.',
            recommendation: 'None — this is compliant behaviour.',
            weight: 1
        };
    }

    return {
        id: 'transport-mixed-content',
        category: 'Transport Security',
        status: 'fail',
        evidence: `Found ${httpResources.length} resource(s) loaded over HTTP on an HTTPS page, e.g. ${httpResources[0]}.`,
        recommendation: 'Update all resource URLs (scripts, images, stylesheets, iframes) to use HTTPS.',
        weight: 1
    };
}

module.exports = { checkHTTPS, checkMixedContent };