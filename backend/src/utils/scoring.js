/**
 * Turns an array of check results into:
 * - per-category scores (weighted)
 * - an overall score, percentage, and letter grade
 *
 * Scoring rule:
 * - pass    = full weight earned
 * - partial = half weight earned
 * - fail    = zero weight earned
 * - unknown = EXCLUDED entirely (not counted in earned OR possible totals),
 *   since "unknown" means the scanner couldn't determine compliance,
 *   not that the site failed. Including it would unfairly penalise
 *   sites where e.g. no forms existed on the scanned page.
 */
function scoreStatus(status) {
    if (status === 'pass') return 1;
    if (status === 'partial') return 0.5;
    if (status === 'fail') return 0;
    return null; // unknown — excluded
}

function letterGrade(percentage) {
    if (percentage >= 90) return 'A';
    if (percentage >= 80) return 'B';
    if (percentage >= 70) return 'C';
    if (percentage >= 60) return 'D';
    return 'F';
}

function complianceLabel(percentage) {
    if (percentage >= 90) return 'Highly Compliant';
    if (percentage >= 70) return 'Substantially Compliant';
    if (percentage >= 50) return 'Partially Compliant';
    if (percentage >= 25) return 'Largely Non-Compliant';
    return 'Non-Compliant';
}

function buildReport(checkResults) {
    const categories = {};

    checkResults.forEach((r) => {
        if (!categories[r.category]) {
            categories[r.category] = { earned: 0, possible: 0, checks: [] };
        }
        const score = scoreStatus(r.status);
        if (score !== null) {
            categories[r.category].earned += score * r.weight;
            categories[r.category].possible += r.weight;
        }
        categories[r.category].checks.push(r);
    });

    const categoryScores = Object.entries(categories).map(([name, data]) => {
        const percentage = data.possible > 0 ? Math.round((data.earned / data.possible) * 100) : null;
        return {
            category: name,
            percentage,
            earned: data.earned,
            possible: data.possible,
            checks: data.checks
        };
    });

    const totalEarned = categoryScores.reduce((sum, c) => sum + c.earned, 0);
    const totalPossible = categoryScores.reduce((sum, c) => sum + c.possible, 0);
    const overallPercentage = totalPossible > 0 ? Math.round((totalEarned / totalPossible) * 100) : 0;

    return {
        overallPercentage,
        grade: letterGrade(overallPercentage),
        complianceLabel: complianceLabel(overallPercentage),
        totalChecks: checkResults.length,
        scoredChecks: checkResults.filter(r => scoreStatus(r.status) !== null).length,
        unknownChecks: checkResults.filter(r => r.status === 'unknown').length,
        categoryScores,
        checkResults
    };
}

module.exports = { buildReport, scoreStatus, letterGrade, complianceLabel };