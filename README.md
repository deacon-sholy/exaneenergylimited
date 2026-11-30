# Exane Energy Limited Website

Responsive corporate website for Exane Energy Limited, built with HTML, CSS,
and vanilla JavaScript. It is a static site: there is no build step or
framework dependency.

## Run locally

From the project directory, start Python's built-in web server:

```powershell
python -m http.server 4173 --bind 127.0.0.1
```

Then open <http://127.0.0.1:4173/>. In VS Code, you can also run the
**Preview Exane website** task from `.vscode/tasks.json`.

## Project contents

- `index.html` - main website
- `css/style.css` - layout, styling, and responsive behavior
- `js/script.js` - navigation, animations, contact form, and cookie consent
- `assets/` - logos, icons, team portraits, and website photography
- `policies/privacy.html` - privacy policy, including cookie use
- `policies/accessibility.html` - accessibility statement
- `sitemap.xml` and `robots.txt` - search engine discovery
- On-page SEO: canonical URLs, Open Graph/Twitter tags, and JSON-LD structured data

## Live website

- Production: <https://exaneenergylimited.com> (`www` redirects to the apex domain)
- Vercel project: `exaneenergylimited` (windekgroup team)
- The `main` branch deploys to production automatically through the connected GitHub repository.

## Before publishing

- Review the privacy and accessibility pages and the cookie consent banner for
  accuracy, and have legal or compliance advisers review them as appropriate.
- Confirm the company's contact details, map location, and website content.
- The contact form submits through FormSubmit to `info@exaneenergylimited.com`.
  The recipient must confirm FormSubmit's activation email before submissions
  are delivered.
- Deploy the project as a static website by uploading the site files and
  folders to your web host.

## Web developer

**Deacon Sholy** - Web Developer

- Phone: [0703437176](tel:0703437176)
- Email: [sholy.sam007@gmail.com](mailto:sholy.sam007@gmail.com)
