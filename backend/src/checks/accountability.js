const cheerio = require('cheerio');

/**
 * Check: Is a Data Protection Officer (DPO) or data controller contact published?
 * Maps to: NDPA 2023 s.32 (mandatory DPO appointment and published contact
 * for organisations processing personal data at scale, e.g. universities)
 *
 * Approach: look for DPO-related keywords near contact info (email/phone),
 * and separately check for a generic "Data Protection Officer" mention
 * anywhere on the page. This is a heuristic — a DPO contact buried in a
 * PDF privacy policy (not the HTML page itself) would be missed, which is
 * a limitation worth noting in your methodology.
 */
function checkDPOContact(pageResult) {
    const { html, ok } = pageResult;

    if (!ok) {
        return {
            id: 'accountability-dpo-contact',
            category: 'Accountability',
            status: 'unknown',
            evidence: `Could not connect to the site: ${pageResult.error}`,
            recommendation: 'Verify the URL is reachable and the server is online.',
            weight: 3
        };
    }

    const $ = cheerio.load(html);
    const bodyText = $('body').text();
    const bodyTextLower = bodyText.toLowerCase();

    const dpoKeywords = [
        'data protection officer',
        'dpo@',
        'data protection compliance organisation',
        'data controller',
        'dpco'
    ];

    const matchedKeyword = dpoKeywords.find(kw => bodyTextLower.includes(kw));

    // Look for an email address near the matched keyword as supporting evidence
    const emailMatch = bodyText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g);
    const dpoEmail = emailMatch ? emailMatch.find(e => e.toLowerCase().includes('dpo') || e.toLowerCase().includes('privacy') || e.toLowerCase().includes('dataprotection')) : null;

    if (matchedKeyword || dpoEmail) {
        return {
            id: 'accountability-dpo-contact',
            category: 'Accountability',
            status: 'pass',
            evidence: dpoEmail
                ? `Found a DPO/privacy-related contact email: ${dpoEmail}.`
                : `Found reference to "${matchedKeyword}" on the page.`,
            recommendation: 'Confirm this contact is actively monitored and clearly reachable from the homepage, not buried in a footer link.',
            weight: 3
        };
    }

    return {
        id: 'accountability-dpo-contact',
        category: 'Accountability',
        status: 'fail',
        evidence: 'No reference to a Data Protection Officer, data controller, or related contact was found on the page.',
        recommendation: 'Appoint and publish DPO contact details (name/role and email) per NDPA 2023 s.32, ideally linked from the site footer.',
        weight: 3
    };
}

module.exports = { checkDPOContact };