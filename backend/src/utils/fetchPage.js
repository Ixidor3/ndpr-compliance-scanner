const axios = require('axios');

async function fetchPage(inputUrl, options = {}) {
    const timeout = options.timeout || parseInt(process.env.REQUEST_TIMEOUT_MS, 10) || 10000;

    let urlToFetch = inputUrl.trim();
    if (!/^https?:\/\//i.test(urlToFetch)) {
        urlToFetch = 'http://' + urlToFetch;
    }

    try {
        const response = await axios.get(urlToFetch, {
            timeout,
            maxRedirects: 10,
            headers: {
                'User-Agent': 'Mozilla/5.0 (compatible; NDPR-Compliance-Scanner/0.1; +academic-research-tool)'
            },
            validateStatus: () => true
        });

        const finalUrl = response.request?.res?.responseUrl || response.config.url || urlToFetch;

        return {
            ok: true,
            requestedUrl: urlToFetch,
            finalUrl,
            redirectedToHttps: urlToFetch.startsWith('http://') && finalUrl.startsWith('https://'),
            statusCode: response.status,
            headers: response.headers,
            html: response.data,
            error: null
        };
    } catch (err) {
        return {
            ok: false,
            requestedUrl: urlToFetch,
            finalUrl: null,
            redirectedToHttps: false,
            statusCode: null,
            headers: {},
            html: '',
            error: err.message
        };
    }
}

module.exports = { fetchPage };