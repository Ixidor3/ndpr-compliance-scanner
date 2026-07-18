const express = require('express');
const router = express.Router();
const { runScan } = require('../utils/runScan');
const { validateUrl } = require('./scan');

const MAX_BATCH_SIZE = 15;

/**
 * POST /scan/batch  { urls: ["futo.edu.ng", "unn.edu.ng", ...] }
 *
 * Runs scans sequentially (not in parallel) rather than firing all
 * requests at once. This is deliberate: parallel requests to multiple
 * university servers at once looks more like a coordinated probe, and
 * sequential scanning is kinder to servers that may be slow or fragile.
 * It's slower, but appropriate for an academic tool scanning real
 * institutions you don't control.
 */
router.post('/', async (req, res) => {
    const { urls } = req.body || {};

    if (!Array.isArray(urls) || urls.length === 0) {
        return res.status(400).json({ error: 'A non-empty "urls" array is required.' });
    }

    if (urls.length > MAX_BATCH_SIZE) {
        return res.status(400).json({ error: `Maximum ${MAX_BATCH_SIZE} URLs per batch request.` });
    }

    const results = [];

    for (const rawUrl of urls) {
        const validation = validateUrl(rawUrl);

        if (!validation.valid) {
            results.push({ requestedUrl: rawUrl, ok: false, error: validation.error });
            continue;
        }

        try {
            const result = await runScan(validation.cleanedUrl);
            results.push(result);
        } catch (err) {
            results.push({ requestedUrl: rawUrl, ok: false, error: err.message });
        }
    }

    // Build a comparison summary across all successful scans, sorted
    // best-to-worst — this is the table you'll want for your report.
    const successful = results.filter(r => r.ok);
    const comparison = successful
        .map(r => ({
            scannedUrl: r.scannedUrl,
            overallPercentage: r.overallPercentage,
            grade: r.grade,
            complianceLabel: r.complianceLabel
        }))
        .sort((a, b) => b.overallPercentage - a.overallPercentage);

    return res.json({
        scannedAt: new Date().toISOString(),
        totalRequested: urls.length,
        totalSucceeded: successful.length,
        totalFailed: results.length - successful.length,
        comparison,
        results
    });
});

module.exports = router;