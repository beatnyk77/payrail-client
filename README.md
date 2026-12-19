# payrail-client

Thin clients for the **PayRail** payment rail validation API, in JavaScript and Python, plus the MCP config to connect an agent to the same service.

PayRail checks that a payment identifier is well formed and reports which payment rails can carry money to it, with the source and its release date behind every flag.

- Identifiers: IFSC (India), IBAN, BIC, ABA routing number (US), UK sort code with account number.
- Rails: NEFT, RTGS, IMPS and UPI for India; SEPA and SWIFT for cross-border.
- Endpoint: `https://payrail.foundersoffice.co` — open, no key, no quota on `/v1/validate`.

A valid verdict means the identifier is well formed and, where a source exists, that the institution is listed for a scheme. It does not mean the account exists, is open, belongs to the name you hold, or is safe to pay. This is not a compliance or fraud product.

## A working call

```bash
curl -sS https://payrail.foundersoffice.co/v1/validate \
  -H 'content-type: application/json' \
  -d '{"ifsc":"HDFC0000001","currency":"INR","amount_minor":250000}'
```

That returns a verdict with the institution, each rail's support and the basis for it, the recommended rail, and `data_as_of` / `data_age_days` for the sources used.

## JavaScript

Node 18 or newer. No dependencies.

```js
import { PayRail } from './src/index.js';   // or: import { PayRail } from '@foundersoffice/payrail'

const payrail = new PayRail();

const verdict = await payrail.validate({
  ifsc: 'HDFC0000001',
  currency: 'INR',
  amount_minor: 250000,
});

console.log(verdict.institution.name, verdict.recommended_rail);
```

Run the bundled example with `node examples/validate.mjs`.

Also on the client: `payrail.dataSources()` for every source with its release and age, and `payrail.health()`.

## Python

Python 3.9 or newer. No dependencies.

```python
from payrail_client import PayRail

payrail = PayRail()
verdict = payrail.validate(ifsc="HDFC0000001", currency="INR", amount_minor=250000)
print(verdict["institution"]["name"], verdict["recommended_rail"])
```

`payrail.data_sources()` and `payrail.health()` mirror the JavaScript client.

## MCP

PayRail is a remote MCP server over streamable HTTP, with no authentication. Add it to any MCP client that supports remote servers:

```json
{
  "mcpServers": {
    "payrail": {
      "type": "http",
      "url": "https://payrail.foundersoffice.co/mcp"
    }
  }
}
```

Claude Code:

```bash
claude mcp add --transport http payrail https://payrail.foundersoffice.co/mcp
```

Three tools: `validate_payment_route`, `check_rail_reachability` and `describe_data_freshness`.

It is listed in the official MCP Registry as `co.foundersoffice/payrail`.

## What a verdict tells you

- `valid` — the identifier is well formed. A `valid: false` verdict is still HTTP 200: the request was well formed, the identifier is not.
- `supported_rails` — one entry per rail, each with `supported`, a `basis` saying what the verdict rests on, and a note where one is needed.
- `recommended_rail` — the rail PayRail would use, and why. Supply `amount_minor` and the recommendation becomes amount-aware, because RTGS has a floor and IMPS has a ceiling.
- `data_as_of`, `data_age_days`, `data_sources` — the release and effective date of every source used.

## Data sources

- **IFSC**: the Razorpay IFSC dataset, MIT licence, release v2.0.62, effective 2026-08-15. Rail flags for Indian branches come from that dataset's own NEFT, RTGS, IMPS and UPI fields.
- **IBAN**: the SWIFT ISO 13616 IBAN Registry, release 103, effective 2026-09-01. Length and structure only; the registry file is not redistributed.

Deliberately not held, and reported as such: the EPC Registers of Participants (so SEPA scheme participation per institution is not reported), the Federal Reserve E-Payments Routing Directory (so US routing numbers are checksum-checked only), and a licensed BIC directory (so SWIFT membership is never asserted).

`GET /v1/data-sources` returns all of this, including the sources not held and why.

## What is in this repository

```
src/                  JavaScript client and TypeScript types
examples/             a runnable example and an MCP config
python/               Python client and its packaging
```

This repository holds clients only. The service itself is not here.

## Links

- Product: https://payrail.foundersoffice.co/
- API playground and reference: https://payrail.foundersoffice.co/api/
- OpenAPI 3.1 contract: https://payrail.foundersoffice.co/openapi.json
- Pricing: https://payrail.foundersoffice.co/pricing/
- Source licences and attribution: https://payrail.foundersoffice.co/notice/
