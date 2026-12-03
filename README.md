# Cedarline Lending — Portfolio Demo

![Validate demo](https://github.com/Giftmathoto/cedarline-loan-management-demo/actions/workflows/ci.yml/badge.svg)

A fictional lending platform built as a portfolio project. It demonstrates three connected experiences:

- **Public website** — a polished landing page, product overview and illustrative repayment calculator.
- **Customer portal** — a customer-facing dashboard for viewing a sample loan, payment activity and document status.
- **Management workspace** — an internal-style dashboard for reviewing applications, customers, loans and documents.

> [!IMPORTANT]
> This is a demonstration application only. Cedarline Lending is fictional. All names, balances, applications, documents and activity are synthetic sample data. The demo has no real authentication, lending functionality, payment processing, credit checks, document storage, database or external service connection. Do not enter real personal, financial or identity information.

## Demo entry points

| Experience | Page |
| --- | --- |
| Public website | `index.html` |
| Customer portal | `portal.html` |
| Management workspace | `management.html` |

The portal opens with a sample customer profile. The management workspace is open as a clearly labelled demo. Actions such as approving an application, reviewing a document or recording a payment update browser-local demo state only.

## Run locally

Requirements: Node.js 18+.

```bash
npm run dev
```

Then open [http://localhost:4173](http://localhost:4173).

No environment variables, API keys, database, cloud account or third-party service are required.

## Demo features

- Responsive public marketing site with a sample repayment estimator.
- Customer dashboard with account summary, loan details, payment history and document checklist.
- Management overview with sample portfolio KPIs.
- Application workflow actions: approve, request documents and decline.
- Document review actions and a simulated payment action.
- Shared sample state between the customer portal and management workspace using browser `localStorage`.
- Reset control to restore the original fictional dataset.

## Architecture

This is intentionally a static front-end mock. It uses semantic HTML, CSS and vanilla JavaScript so reviewers can run it without installing a framework or configuring infrastructure.

```text
.
├── index.html
├── portal.html
├── management.html
├── styles.css
├── app.js
├── data/
│   └── demo-data.json
├── assets/
│   └── cedarline-mark.svg
├── scripts/
│   └── serve.mjs
└── tests/
    └── demo-data.test.mjs
```

## Data and privacy

- Sample records live in `data/demo-data.json`.
- Changes are saved only in the current browser's local storage.
- Clearing the browser storage or using the Reset Demo button restores the sample dataset.
- No information is sent to a server.
- No production credentials or client-specific configuration is included.

## Important production considerations

A real lending platform requires server-side authentication and authorisation, secure document storage, audit logs, transaction integrity, data encryption, validation, appropriate regulatory controls and independent security testing. None of those production capabilities are provided by this mock.

## License

Released under the MIT License. See [LICENSE](LICENSE).
