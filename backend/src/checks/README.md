# checks/

One file per check category, e.g.:
- transportSecurity.js  (HTTPS, redirect, TLS cert)
- securityHeaders.js    (HSTS, CSP, X-Content-Type-Options...)
- cookies.js            (Secure/HttpOnly/SameSite, consent banner)
- transparency.js       (privacy policy, data subject rights)
- accountability.js     (DPO/controller contact)
- dataMinimisation.js   (sensitive form fields)
- thirdParty.js         (trackers/analytics)
- storageBreach.js      (retention/breach disclosure)

Each check function should return a consistent shape, e.g.:
{ id, category, status: 'pass'|'partial'|'fail'|'unknown', evidence, recommendation, weight }
