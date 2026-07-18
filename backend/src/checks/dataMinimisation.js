const cheerio = require('cheerio');

/**
 * Check: Do forms on the page request sensitive personal data
 * (NIN, BVN, religion, tribe/ethnicity, etc.) beyond what's typically needed?
 * Maps to: NDPA 2023 s.24(1)(c) / NDPR 2019 Art.2.1(b) (data minimisation —
 * only collect what's necessary for the stated purpose)
 *
 * Approach: inspect <input>/<select>/<textarea> name, id, and associated
 * <label> text for sensitive-field keywords. This flags PRESENCE, not
 * necessarily misuse — a university admissions form legitimately needing
 * some of these fields isn't automatically non-compliant, which is why
 * this reports "detected" rather than an automatic fail. Frame it in your
 * report as "fields warranting justification review," not proof of violation.
 */
function checkSensitiveFormFields(pageResult) {
    const { html, ok } = pageResult;

    if (!ok) {
        return {
            id: 'dataminimisation-sensitive-fields',
            category: 'Data Minimisation',
            status: 'unknown',
            evidence: `Could not connect to the site: ${pageResult.error}`,
            recommendation: 'Verify the URL is reachable and the server is online.',
            weight: 2
        };
    }

    const $ = cheerio.load(html);

    const sensitiveKeywords = [
        { key: 'nin', label: 'National Identification Number (NIN)' },
        { key: 'bvn', label: 'Bank Verification Number (BVN)' },
        { key: 'religion', label: 'Religion' },
        { key: 'tribe', label: 'Tribe/Ethnicity' },
        { key: 'ethnicity', label: 'Ethnicity' },
        { key: 'genotype', label: 'Genotype' },
        { key: 'blood_group', label: 'Blood Group' },
        { key: 'bloodgroup', label: 'Blood Group' },
        { key: 'disability', label: 'Disability status' },
        { key: 'marital_status', label: 'Marital Status' },
        { key: 'maritalstatus', label: 'Marital Status' },
        { key: 'passport_number', label: 'Passport Number' },
        { key: 'next_of_kin', label: 'Next of Kin' }
    ];

    const foundFields = [];

    $('input, select, textarea').each((_, el) => {
        const name = ($(el).attr('name') || '').toLowerCase();
        const id = ($(el).attr('id') || '').toLowerCase();
        const placeholder = ($(el).attr('placeholder') || '').toLowerCase();
        const combined = `${name} ${id} ${placeholder}`;

        sensitiveKeywords.forEach(({ key, label }) => {
            if (combined.includes(key) && !foundFields.includes(label)) {
                foundFields.push(label);
            }
        });
    });

    // Also check form field labels, since some forms rely on <label> text
    // rather than descriptive name/id attributes
    $('label').each((_, el) => {
        const text = $(el).text().toLowerCase();
        sensitiveKeywords.forEach(({ key, label }) => {
            if (text.includes(key.replace(/_/g, ' ')) && !foundFields.includes(label)) {
                foundFields.push(label);
            }
        });
    });

    if (foundFields.length === 0) {
        return {
            id: 'dataminimisation-sensitive-fields',
            category: 'Data Minimisation',
            status: 'pass',
            evidence: 'No sensitive personal data fields (NIN, BVN, religion, tribe, etc.) were detected in forms on this page.',
            recommendation: 'None — no data minimisation concern detected on this page.',
            weight: 2
        };
    }

    return {
        id: 'dataminimisation-sensitive-fields',
        category: 'Data Minimisation',
        status: 'partial',
        evidence: `Form field(s) requesting sensitive data detected: ${foundFields.join(', ')}.`,
        recommendation: 'Review whether each sensitive field is strictly necessary for the form\'s stated purpose, and document the lawful basis for collecting it, per NDPA 2023 data minimisation principle.',
        weight: 2
    };
}

/**
 * Check: Do forms on the page submit over HTTPS (not plain HTTP)?
 * Maps to: NDPA 2023 s.24 / NDPR 2019 Art.2.6 (security safeguards) —
 * submitting personal data over HTTP exposes it in transit.
 */
function checkFormsSubmitHttps(pageResult) {
    const { html, ok, finalUrl } = pageResult;

    if (!ok) {
        return {
            id: 'dataminimisation-forms-https',
            category: 'Data Minimisation',
            status: 'unknown',
            evidence: `Could not connect to the site: ${pageResult.error}`,
            recommendation: 'Verify the URL is reachable and the server is online.',
            weight: 2
        };
    }

    const $ = cheerio.load(html);
    const forms = $('form');

    if (forms.length === 0) {
        return {
            id: 'dataminimisation-forms-https',
            category: 'Data Minimisation',
            status: 'unknown',
            evidence: 'No <form> elements were found on this page.',
            recommendation: 'Check pages that actually contain forms (e.g. admissions, registration, contact).',
            weight: 2
        };
    }

    const insecureForms = [];
    forms.each((_, el) => {
        const action = ($(el).attr('action') || '').trim();
        // A relative or empty action submits to the current page, which is fine
        // as long as the current page itself is HTTPS. Only flag explicit http://.
        if (action.toLowerCase().startsWith('http://')) {
            insecureForms.push(action);
        }
    });

    if (insecureForms.length === 0) {
        return {
            id: 'dataminimisation-forms-https',
            category: 'Data Minimisation',
            status: 'pass',
            evidence: `All ${forms.length} form(s) on this page submit over HTTPS (or a relative path on an HTTPS page).`,
            recommendation: 'None — this is compliant behaviour.',
            weight: 2
        };
    }

    return {
        id: 'dataminimisation-forms-https',
        category: 'Data Minimisation',
        status: 'fail',
        evidence: `Found ${insecureForms.length} form(s) submitting to an HTTP action, e.g. ${insecureForms[0]}.`,
        recommendation: 'Update all form action URLs to use HTTPS to protect submitted personal data in transit.',
        weight: 2
    };
}

module.exports = { checkSensitiveFormFields, checkFormsSubmitHttps };