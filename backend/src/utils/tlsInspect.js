const tls = require('tls');
const { URL } = require('url');

/**
 * Opens a raw TLS connection to inspect the certificate directly —
 * separate from the axios fetch, since axios doesn't expose full
 * certificate details (issuer, validity dates, etc.).
 */
function inspectCertificate(hostname, port = 443, timeoutMs = 8000) {
    return new Promise((resolve) => {
        const socket = tls.connect(
            { host: hostname, port, servername: hostname, timeout: timeoutMs, rejectUnauthorized: false },
            () => {
                const cert = socket.getPeerCertificate();
                socket.end();

                if (!cert || Object.keys(cert).length === 0) {
                    resolve({ ok: false, error: 'No certificate returned by server' });
                    return;
                }

                resolve({
                    ok: true,
                    issuer: cert.issuer ? cert.issuer.O || cert.issuer.CN : null,
                    subject: cert.subject ? cert.subject.CN : null,
                    validFrom: cert.valid_from,
                    validTo: cert.valid_to,
                    authorized: socket.authorized,
                    authorizationError: socket.authorizationError || null
                });
            }
        );

        socket.on('error', (err) => {
            resolve({ ok: false, error: err.message });
        });

        socket.on('timeout', () => {
            socket.destroy();
            resolve({ ok: false, error: 'TLS connection timed out' });
        });
    });
}

/**
 * Convenience wrapper: takes the final URL from fetchPage() and extracts
 * the hostname to inspect.
 */
async function inspectCertificateFromUrl(urlString) {
    try {
        const { hostname } = new URL(urlString);
        return await inspectCertificate(hostname);
    } catch (err) {
        return { ok: false, error: `Invalid URL: ${err.message}` };
    }
}

module.exports = { inspectCertificate, inspectCertificateFromUrl };