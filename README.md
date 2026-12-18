# EverAttent Website

EverAttent marketing site for EverAttent. Static, responsive HTML and CSS with 11 industry solution pages. Separate from the AIReceptionist application; no backend, database, API keys, forms, analytics or runtime JavaScript are required.

## Local validation

Use Node.js 20 or newer. Run `npm run check` to verify required pages, internal links and assets, sitemap, redirects, and deployment configuration. To preview using Cloudflare's local runtime, run `npm run dev` (Wrangler may need to be downloaded on first use).

## Cloudflare Workers Builds

Connect this repository using Workers & Pages > Create application > From Git repository. Authorize only this repository. Select the `main` production branch and use:

- Worker name: `everattent` (must match `wrangler.jsonc`)
- Root directory: repository root (`.`)
- Build command: `npm run check`
- Deploy command: `npx wrangler deploy`

No environment variables or secrets are required. The `public/` directory is the only deployed asset directory. The custom 404 page returns a 404 status. `_headers` and `_redirects` contain the existing security headers and legacy route redirects.

Review the generated workers.dev address before adding custom domains. A workers.dev address is public unless access restrictions are configured. Add `everattent.com` and optionally `www.everattent.com` through Workers settings only after approval; preserve existing email routing and DNSSEC. Verify HTTPS, navigation, CSS, all eleven solution routes, 404 handling and response headers after deployment.

## Content and launch

The site describes a pre-launch platform and intended capabilities, not a live production service. Restaurants, apartments and pharmacy administrative workflows are initial pilot priorities. The homepage demonstrates scripted scenarios with native HTML disclosure controls, not live calls or real testimonials. Pilot interest is via email only; no sign-up database or form is added. Publish real testimonials and call videos only with explicit permission and verified content. Healthcare features are subject to compliance readiness. Review legal, privacy and brand clearance before launch. The informational contact link uses hello@everattent.com; outbound email setup is separate.

Do not commit secrets, personal data, or backend credentials. Keep changes focused and use pull requests for future updates.
