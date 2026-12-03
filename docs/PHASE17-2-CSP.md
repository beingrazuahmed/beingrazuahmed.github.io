# Phase 17.2: Browser security policy on GitHub Pages

Baseline: GitHub Pages served HTTPS and HSTS on four sampled public HTML routes and redirected the home page from HTTP to HTTPS. No HTTP Content Security Policy (CSP) header was observed on those routes. Keep the current host, deployment settings, tracking and report files unchanged.

This candidate places the policy immediately after the UTF-8 declaration, before scripts and styles:

| Route | Policy scope |
| --- | --- |
| Research dashboard | Block plug-in objects and base URL overrides and limit native form submission to this site. The optimized stylesheet loader still uses inline event handlers, so this route does not yet constrain its scripts or styles. |
| Ask Razu | Same basic policy, plus scripts restricted to local files and the existing Cloudflare analytics script host; no inline event handlers. |
| Scientific figures and density demo | Deny resources by default, allow only the local styles and images, and allow local JavaScript on the interactive density page only. No form submission or plug-in objects. |

The browser matrix exercises the dated report link and existing CSS loader, an Ask Razu response, the chart/data download, and the density table. Chromium also exercises keyboard entry into the WebGL view and its rotation control; other profiles verify the 2D fallback. Analytics is simulated in these checks so they do not generate traffic or rely on the provider. This does not change analytics on the public site.

This is a scoped meta policy, not a response-header rollout or protection for every page. An HTML meta policy cannot provide report-only enforcement or `frame-ancestors`. A response-header policy would require a separately verified hosting capability; leave that and broader script hardening for separate compatibility work. Roll back this scoped candidate by reverting the four meta tags if a visitor-path regression appears.

References: [GitHub Pages HTTPS](https://docs.github.com/en/pages/getting-started-with-github-pages/securing-your-github-pages-site-with-https) · [CSP Level 3: meta delivery](https://www.w3.org/TR/CSP3/#meta-element)
