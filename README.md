<p align="center">
  <img src="public/signoff-logo.png" alt="signoff" height="44" />
</p>

<h3 align="center">Find the accounts you forgot.</h3>

<p align="center">
  A 100% client-side web utility that scans your <code>.mbox</code> mail export directly in the browser to list every service you've signed up for, filter out ads &amp; spam, and take you straight to each account's deletion page.
</p>

---

## Why signoff?

Most "find my accounts" tools require full OAuth access (`gmail.readonly`), which is restricted by Google and asks users to trust a third-party server with their entire inbox. **signoff** takes a zero-trust, client-side approach:

- **100% in-browser parsing:** Drop a `.mbox` export (Google Takeout, Apple Mail, Thunderbird, or Outlook). Files are streamed in 4 MB header-only chunks via the Web File API (`File.slice`) — your emails never leave your device.
- **Direct deletion links + consequence warnings:** Integrates 2,600+ services from the open-source JustDeleteMe directory with plain-language difficulty labels (`Easy · ~2 min`, `Password needed`, `Email support`, `Cannot delete`) and an inline consequence notice before opening any deletion page.
- **Unified triage workflow:** Review accounts with `Keep | Unsure | Delete…`, track progress (`X of Y reviewed`), `Undo` decisions, sort by oldest first, and export your review list as a CSV.
- **Ads & Spam cleanup:** Automatically separates marketing, newsletters, and spam into a separate tab with nothing pre-selected, quiet row actions, and a one-click Gmail search query or sender-address copy for Apple Mail and Outlook.

---

## Privacy & Security

signoff is engineered so user email data cannot be leaked or stored:

- **No backend, no uploads:** All parsing happens in memory inside your browser tab. Closing or resetting the tab clears all scan data.
- **No accounts, cookies, or analytics:** Zero `localStorage`, `sessionStorage`, tracking pixels, or third-party analytics scripts.
- **Strict Content Security Policy & Referrer Policy:** Enforced via `<meta>` tags (`no-referrer`, `form-action 'none'`, restricted `img-src` / `connect-src`).
- **Safe external links & CSV export:** Outbound `List-Unsubscribe` and deletion links are validated to `http://` or `https://` and opened with `rel="noopener noreferrer"`. Exported CSV cells escape leading formula characters (`=`, `+`, `-`, `@`, `\t`, `\r`).
- **Disclosed third-party requests:** Service favicons are fetched from Google's public favicon endpoint using only the discovered domain name (never email addresses or message contents).

---

## Legal & Open-Source Attributions

- **Disclaimer:** signoff is provided **"as is"** without warranties of any kind. Deleting an account on a third-party service is often permanent; always review the consequence notice and destination service's terms before confirming deletion.
- **No Affiliation:** signoff is not affiliated with Google, Apple, Microsoft, or any service listed in scan results.
- **JustDeleteMe Directory (MIT License):** Account deletion URLs, difficulty ratings, and notes are sourced in part from [`jdm-contrib/jdm`](https://github.com/jdm-contrib/jdm) (Copyright © 2013–2020 Robb Lewis, The JDM Contrib Team, & various contributors, MIT License).
- **Icons:** [`lucide-react`](https://lucide.dev) (ISC License).

---

## Local Development

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

> **Hosting note:** When deploying to Vercel, Netlify, or Cloudflare Pages, configure HTTP response headers for `X-Frame-Options: DENY` and `X-Content-Type-Options: nosniff`.
