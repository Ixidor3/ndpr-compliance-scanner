const express = require('express');
const router = express.Router();
const { runScan } = require('../utils/runScan');

/**
 * Basic SSRF guard: block scans of localhost/private/internal addresses.
 */
function isBlockedHost(hostname) {
    const blockedPatterns = [
        /^localhost$/i,
        /^127\./,
        /^0\.0\.0\.0$/,
        /^10\./,
        /^172\.(1[6-9]|2\d|3[01])\./,
        /^192\.168\./,
        /^169\.254\./,
        /^\[?::1\]?$/
    ];
    return blockedPatterns.some(pattern => pattern.test(hostname));
}

function validateUrl(url) {
    if (!url || typeof url !== 'string' || url.trim().length === 0) {
        return { valid: false, error: 'A "url" field is required.' };
    }
    const cleanedUrl = url.trim();
    if (cleanedUrl.length > 2048) {
        return { valid: false, error: 'URL is too long.' };
    }
    if (/^(javascript|file|data|ftp):/i.test(cleanedUrl)) {
        return { valid: false, error: 'Only http/https URLs are supported.' };
    }
    let hostname;
    try {
        const normalized = /^https?:\/\//i.test(cleanedUrl) ? cleanedUrl : `http://${cleanedUrl}`;
        hostname = new URL(normalized).hostname;
    } catch (err) {
        return { valid: false, error: 'The provided URL is not valid.' };
    }
    if (isBlockedHost(hostname)) {
        return { valid: false, error: 'Scanning local/internal/private addresses is not permitted.' };
    }
    return { valid: true, cleanedUrl };
}

router.post('/', async (req, res) => {
    const { url } = req.body || {};
    const validation = validateUrl(url);

    if (!validation.valid) {
        return res.status(400).json({ error: validation.error });
    }

    try {
        const result = await runScan(validation.cleanedUrl);

        if (!result.ok) {
            return res.status(502).json({
                error: 'Could not reach the target site.',
                details: result.error
            });
        }

        const { ok, ...report } = result;
        return res.json(report);
    } catch (err) {
        console.error('Scan error:', err);
        return res.status(500).json({ error: 'An unexpected error occurred while scanning.', details: err.message });
    }
});

module.exports = router;
module.exports.validateUrl = validateUrl;