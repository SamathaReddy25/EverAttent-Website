# EverAttent Website

Approved v2.0 marketing site for EverAttent. Static, responsive HTML and CSS with 10 industry solution pages. Separate from the AIReceptionist application; no backend, database, API keys, forms or analytics are required. The only script is the support chat (below).

## Local validation

Use Node.js 20 or newer. Run `npm run check` to verify required pages, internal links and assets, sitemap, redirects, and deployment configuration. To preview using Cloudflare's local runtime, run `npm run dev` (Wrangler may need to be downloaded on first use).

## Cloudflare Workers Builds

Connect this repository using Workers & Pages > Create application > From Git repository. Authorize only this repository. Select the `main` production branch and use:

- Worker name: `everattent` (must match `wrangler.jsonc`)
- Root directory: repository root (`.`)
- Build command: `npm run check`
- Deploy command: `npx wrangler deploy`

No environment variables or secrets are required. The `public/` directory is the only deployed asset directory. The custom 404 page returns a 404 status. `_headers` and `_redirects` contain the existing security headers and legacy route redirects.

Review the generated workers.dev address before adding custom domains. A workers.dev address is public unless access restrictions are configured. Add `everattent.com` and optionally `www.everattent.com` through Workers settings only after approval; preserve existing email routing and DNSSEC. Verify HTTPS, navigation, CSS, all ten solution routes, 404 handling and response headers after deployment.

## Content and launch

The site describes a pre-launch platform and intended capabilities, not a live production service. Restaurants and apartments are initial priorities. Healthcare features are subject to compliance readiness. Review legal, privacy and brand clearance before launch. The informational contact link uses hello@everattent.com; outbound email setup is separate.

Do not commit secrets, personal data, or backend credentials. Keep changes focused and use pull requests for future updates.

## Support chat

Every page loads `public/assets/support-chat.js` (`<script src="/assets/support-chat.js" data-api="https://app.everattent.com" defer>`). The "Need help? Chat with us" button opens a guided chat: name, email, business (optional), phone (optional), topic and description. On "Send ticket" it posts to `POST {data-api}/support/tickets` on the AIReceptionist API, and the visitor gets a reference such as `EA-1A2B3C4D`. The team handles tickets in **AIReceptionist admin → Support tickets** (see AIReceptionist `docs/project/support-tickets.md`).

- If the API is unreachable, busy or rate-limited, the chat offers a pre-filled email to hello@everattent.com instead, so no question is lost.
- No cookies, storage, analytics or HTML injection: visitor text is shown with `textContent` only. `npm run check` enforces this.
- `_headers` allows same-origin scripts and `connect-src` to the support API only. If the API moves, change `data-api` on every page and `connect-src` together; `npm run check` verifies they match.
- The chat only works once the API is publicly deployed with migration 372 and `SUPPORT_ALLOWED_ORIGINS` includes this site.

## Testimonials

`index.html` contains a hidden `#testimonials` section. Publish only real customer quotes, with each person's written permission to be named: add `<figure class="testimonial" data-consent="written">` entries, then remove `hidden`. `npm run check` refuses a visible section without consent markers. Never invent quotes.

## Website booking-call video

The scripted fictional salon demo is prerecorded, not a live-call benchmark. The revised MP4 uses Deepgram Aura-2 Thalia (`aura-2-thalia-en`) for the seven receptionist replies and Aura-2 Iris (`aura-2-iris-en`, generated at 1.10× speed) for the five customer replies. The owner-approved conversation demonstrates a neutral service inquiry, explicit women’s haircut pricing question, appointment time request, separate name prompt and response, read-back and keypad submission, owner approval, and consent-based SMS confirmation. The original narrator, keypad tone and visual design are retained; visual messages and transcript match the updated dialogue, and turn gaps are edited for illustrative pacing. No API keys, live synthesis, provider calls from the browser, or application/backend changes are needed. The video is 1280×720 H.264/AAC with fast-start MP4 optimization. The 61.700-second preview was reviewed and explicitly approved by the owner before release.
