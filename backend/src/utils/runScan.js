const { fetchPage } = require('./fetchPage');
const { buildReport } = require('./scoring');

const { checkHTTPS, checkMixedContent } = require('../checks/transportSecurity');
const { checkTLSCertificate } = require('../checks/tlsCertificate');
const {
    checkHSTS,
    checkCSP,
    checkXContentTypeOptions,
    checkClickjackingProtection,
    checkReferrerPolicy
} = require('../checks/securityHeaders');
const { checkPrivacyPolicy, checkDataSubjectRights } = require('../checks/transparency');
const { checkCookieFlags, checkCookieConsentBanner } = require('../checks/cookies');
const { checkThirdPartyTrackers } = require('../checks/thirdParty');
const { checkDPOContact } = require('../checks/accountability');
const { checkSensitiveFormFields, checkFormsSubmitHttps } = require('../checks/dataMinimisation');
const { checkRetentionAndBreachDisclosure } = require('../checks/storageBreach');

/**
 * Runs the full 17-check scan against a single URL and returns the built
 * report, or an error object if the site couldn't be reached. This is the
 * single source of truth for "what a scan does" — both the single-URL
 * route and the batch route call this, so they can never drift apart.
 */
async function runScan(url) {
    const pageResult = await fetchPage(url);

    if (!pageResult.ok) {
        return {
            ok: false,
            requestedUrl: url,
            error: pageResult.error
        };
    }

    const tlsResult = await checkTLSCertificate(pageResult);

    const checkResults = [
        tlsResult,
        checkHTTPS(pageResult),
        checkMixedContent(pageResult),
        checkHSTS(pageResult),
        checkCSP(pageResult),
        checkXContentTypeOptions(pageResult),
        checkClickjackingProtection(pageResult),
        checkReferrerPolicy(pageResult),
        checkPrivacyPolicy(pageResult),
        checkDataSubjectRights(pageResult),
        checkCookieFlags(pageResult),
        checkCookieConsentBanner(pageResult),
        checkThirdPartyTrackers(pageResult),
        checkDPOContact(pageResult),
        checkSensitiveFormFields(pageResult),
        checkFormsSubmitHttps(pageResult),
        checkRetentionAndBreachDisclosure(pageResult)
    ];

    const report = buildReport(checkResults);

    return {
        ok: true,
        scannedUrl: pageResult.finalUrl,
        scannedAt: new Date().toISOString(),
        ...report
    };
}

module.exports = { runScan };