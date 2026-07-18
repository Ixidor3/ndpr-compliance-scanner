/**
 * Check: Are third-party analytics/tracking scripts present?
 * Maps to: NDPA 2023 s.28 / NDPR 2019 Art.2.11-2.12 (cross-border transfer,
 * third-party data sharing require lawful basis/disclosure)
 *
 * Approach: scan <script> src attributes and inline script content for
 * known tracker domains/snippets. This is a signal of potential data
 * sharing, not proof of non-compliance — trackers CAN be used lawfully
 * if disclosed and consented to, which is why this check reports
 * "detected" findings rather than automatic fails, leaving the
 * pass/fail judgement paired with the consent-banner and privacy-policy
 * checks in your final report narrative.
 */
function checkThirdPartyTrackers(pageResult) {
    const { html, ok } = pageResult;

    if (!ok) {
        return {
            id: 'thirdparty-trackers',
            category: 'Third-Party Sharing & Cross-Border Transfer',
            status: 'unknown',
            evidence: `Could not connect to the site: ${pageResult.error}`,
            recommendation: 'Verify the URL is reachable and the server is online.',
            weight: 2
        };
    }

    const htmlLower = html.toLowerCase();

    const trackers = [
        { name: 'Google Analytics', pattern: /google-analytics\.com|gtag\(|googletagmanager\.com/ },
        { name: 'Meta/Facebook Pixel', pattern: /connect\.facebook\.net|fbq\(/ },
        { name: 'Google Ads', pattern: /googleadservices\.com|googlesyndication\.com/ },
        { name: 'Hotjar', pattern: /hotjar\.com/ },
        { name: 'Microsoft Clarity', pattern: /clarity\.ms/ },
        { name: 'TikTok Pixel', pattern: /analytics\.tiktok\.com/ },
        { name: 'LinkedIn Insight', pattern: /snap\.licdn\.com/ },
        { name: 'Twitter/X Pixel', pattern: /static\.ads-twitter\.com/ }
    ];

    const detected = trackers.filter(t => t.pattern.test(htmlLower));

    if (detected.length === 0) {
        return {
            id: 'thirdparty-trackers',
            category: 'Third-Party Sharing & Cross-Border Transfer',
            status: 'pass',
            evidence: 'No known third-party analytics/tracking scripts were detected in the page HTML.',
            recommendation: 'None — no third-party data sharing signal detected on this page.',
            weight: 2
        };
    }

    const names = detected.map(t => t.name).join(', ');

    return {
        id: 'thirdparty-trackers',
        category: 'Third-Party Sharing & Cross-Border Transfer',
        status: 'partial',
        evidence: `Detected third-party tracking/analytics script(s): ${names}. These typically transfer visitor data to servers outside Nigeria.`,
        recommendation: 'Disclose these third parties and the cross-border transfer in the privacy policy, and obtain consent before loading them, per NDPA 2023 s.28.',
        weight: 2
    };
}

module.exports = { checkThirdPartyTrackers };