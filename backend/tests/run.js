require('dotenv').config();
const { fetchPage } = require('../src/utils/fetchPage');
const { checkHTTPS, checkMixedContent } = require('../src/checks/transportSecurity');
const {
    checkHSTS,
    checkCSP,
    checkXContentTypeOptions,
    checkClickjackingProtection,
    checkReferrerPolicy
} = require('../src/checks/securityHeaders');
const { checkPrivacyPolicy, checkDataSubjectRights } = require('../src/checks/transparency');
const { checkCookieFlags, checkCookieConsentBanner } = require('../src/checks/cookies');
const { checkThirdPartyTrackers } = require('../src/checks/thirdParty');
const { checkDPOContact } = require('../src/checks/accountability');
const { checkSensitiveFormFields, checkFormsSubmitHttps } = require('../src/checks/dataMinimisation');
const { checkRetentionAndBreachDisclosure } = require('../src/checks/storageBreach');
const { checkTLSCertificate } = require('../src/checks/tlsCertificate');


async function main() {
    const url = process.argv[2];

    if (!url) {
        console.error('Usage: node tests/run.js <url>');
        process.exit(1);
    }

    console.log(`\nFetching: ${url}\n`);
    const pageResult = await fetchPage(url);

    if (!pageResult.ok) {
        console.error(`Failed to fetch: ${pageResult.error}`);
        process.exit(1);
    }

    console.log(`Final URL:   ${pageResult.finalUrl}`);
    console.log(`Status code: ${pageResult.statusCode}\n`);

    const tlsResult = await checkTLSCertificate(pageResult);

    const results = [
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
        checkRetentionAndBreachDisclosure(pageResult),
    ];

    results.forEach(r => {
        console.log(`[${r.status.toUpperCase()}] ${r.category} — ${r.id}`);
        console.log(`  Evidence:       ${r.evidence}`);
        console.log(`  Recommendation: ${r.recommendation}\n`);
    });

    const { buildReport } = require('../src/utils/scoring');
    const report = buildReport(results);

    console.log('='.repeat(50));
    console.log('COMPLIANCE REPORT SUMMARY');
    console.log('='.repeat(50));
    console.log(`Overall Score: ${report.overallPercentage}% (Grade ${report.grade})`);
    console.log(`Status: ${report.complianceLabel}`);
    console.log(`Checks scored: ${report.scoredChecks}/${report.totalChecks} (${report.unknownChecks} unknown/excluded)\n`);

    console.log('Category Breakdown:');
    report.categoryScores.forEach(c => {
        const pct = c.percentage === null ? 'N/A' : `${c.percentage}%`;
        console.log(`  ${c.category}: ${pct}`);
    });
}

main();