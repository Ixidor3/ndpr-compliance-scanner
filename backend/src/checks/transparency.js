const cheerio = require('cheerio');

function checkPrivacyPolicy(pageResult) {
    const { html, ok } = pageResult;

    if (!ok) {
        return {
            id: 'transparency-privacy-policy',
            category: 'Transparency & Notice',
            status: 'unknown',
            evidence: `Could not connect to the site: ${pageResult.error}`,
            recommendation: 'Verify the URL is reachable and the server is online.',
            weight: 3
        };
    }

    const $ = cheerio.load(html);
    const keywords = ['privacy policy', 'privacy notice', 'data protection policy', 'privacy statement'];

    let foundLink = null;

    $('a').each((_, el) => {
        if (foundLink) return;
        const text = $(el).text().trim().toLowerCase();
        const href = ($(el).attr('href') || '').toLowerCase();

        const matches = keywords.some(kw => text.includes(kw) || href.includes(kw.replace(/ /g, '-')) || href.includes(kw.replace(/ /g, '')));
        if (matches) {
            foundLink = { text: $(el).text().trim(), href: $(el).attr('href') };
        }
    });

    if (foundLink) {
        return {
            id: 'transparency-privacy-policy',
            category: 'Transparency & Notice',
            status: 'pass',
            evidence: `Found a link referencing a privacy policy: "${foundLink.text}" (${foundLink.href}).`,
            recommendation: 'Confirm the linked page actually contains a substantive privacy policy, not just a placeholder.',
            weight: 3
        };
    }

    return {
        id: 'transparency-privacy-policy',
        category: 'Transparency & Notice',
        status: 'fail',
        evidence: 'No link referencing a privacy policy, privacy notice, or data protection policy was found on the page.',
        recommendation: 'Publish a privacy policy and link to it clearly, ideally in the site footer, per NDPA 2023 s.26 notice requirements.',
        weight: 3
    };
}

/**
 * Check: Does the page explain data subject rights (access, deletion,
 * correction, withdrawal of consent, etc.)?
 * Maps to: NDPA 2023 s.34-38 (data subject rights)
 */
function checkDataSubjectRights(pageResult) {
    const { html, ok } = pageResult;

    if (!ok) {
        return {
            id: 'transparency-data-subject-rights',
            category: 'Transparency & Notice',
            status: 'unknown',
            evidence: `Could not connect to the site: ${pageResult.error}`,
            recommendation: 'Verify the URL is reachable and the server is online.',
            weight: 2
        };
    }

    const $ = cheerio.load(html);
    const bodyText = $('body').text().toLowerCase();

    const rightsKeywords = [
        'right to access',
        'right to erasure',
        'right to be forgotten',
        'right to rectification',
        'right to withdraw consent',
        'your rights',
        'data subject rights',
        'right to delete your data',
        'request deletion of your data'
    ];

    const matched = rightsKeywords.find(kw => bodyText.includes(kw));

    if (matched) {
        return {
            id: 'transparency-data-subject-rights',
            category: 'Transparency & Notice',
            status: 'pass',
            evidence: `Found language explaining data subject rights: "${matched}".`,
            recommendation: 'Confirm the explanation covers all NDPA 2023 rights (access, correction, deletion, objection, portability, consent withdrawal).',
            weight: 2
        };
    }

    return {
        id: 'transparency-data-subject-rights',
        category: 'Transparency & Notice',
        status: 'fail',
        evidence: 'No explanation of data subject rights (access, deletion, correction, consent withdrawal) was found on this page.',
        recommendation: 'Publish a clear explanation of data subject rights under NDPA 2023 s.34-38, ideally within the privacy policy.',
        weight: 2
    };
}

module.exports = { checkPrivacyPolicy, checkDataSubjectRights };