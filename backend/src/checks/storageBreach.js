const cheerio = require('cheerio');

/**
 * Check: Does the page disclose data retention periods and/or
 * breach notification procedures?
 * Maps to: NDPA 2023 s.24(1)(e) / NDPR 2019 Art.2.1(d) (storage limitation)
 * and NDPA 2023 s.40 (breach notification obligations)
 *
 * Approach: keyword search across visible body text for retention and
 * breach-related disclosure language. Like the DPO check, this only
 * scans the fetched page itself — if this info lives inside a linked
 * PDF privacy policy rather than the HTML page, it will be missed.
 * Worth noting as a limitation, and worth manually checking the linked
 * privacy policy page directly when you do your write-up.
 */
function checkRetentionAndBreachDisclosure(pageResult) {
    const { html, ok } = pageResult;

    if (!ok) {
        return {
            id: 'storage-retention-breach',
            category: 'Storage Limitation & Breach Readiness',
            status: 'unknown',
            evidence: `Could not connect to the site: ${pageResult.error}`,
            recommendation: 'Verify the URL is reachable and the server is online.',
            weight: 2
        };
    }

    const $ = cheerio.load(html);
    const bodyText = $('body').text().toLowerCase();

    const retentionKeywords = [
        'data retention',
        'retention period',
        'how long we keep',
        'we retain your data',
        'we will retain'
    ];

    const breachKeywords = [
        'data breach',
        'security breach',
        'breach notification',
        'report a breach',
        'in the event of a breach'
    ];

    const matchedRetention = retentionKeywords.find(kw => bodyText.includes(kw));
    const matchedBreach = breachKeywords.find(kw => bodyText.includes(kw));

    if (matchedRetention && matchedBreach) {
        return {
            id: 'storage-retention-breach',
            category: 'Storage Limitation & Breach Readiness',
            status: 'pass',
            evidence: `Found both retention disclosure ("${matchedRetention}") and breach notification language ("${matchedBreach}").`,
            recommendation: 'None — this is compliant behaviour. Confirm the disclosed retention period is specific (a duration), not vague.',
            weight: 2
        };
    }

    if (matchedRetention || matchedBreach) {
        return {
            id: 'storage-retention-breach',
            category: 'Storage Limitation & Breach Readiness',
            status: 'partial',
            evidence: matchedRetention
                ? `Found retention disclosure ("${matchedRetention}") but no breach notification language.`
                : `Found breach notification language ("${matchedBreach}") but no retention period disclosure.`,
            recommendation: matchedRetention
                ? 'Add a breach notification policy describing how and when affected users/authorities are informed, per NDPA 2023 s.40.'
                : 'Disclose a specific data retention period for personal data collected, per NDPA 2023 storage limitation principle.',
            weight: 2
        };
    }

    return {
        id: 'storage-retention-breach',
        category: 'Storage Limitation & Breach Readiness',
        status: 'fail',
        evidence: 'No retention period or breach notification disclosure was found on this page.',
        recommendation: 'Publish both a data retention period and a breach notification procedure, ideally within the privacy policy, per NDPA 2023 s.24 and s.40.',
        weight: 2
    };
}

module.exports = { checkRetentionAndBreachDisclosure };