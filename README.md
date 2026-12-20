# Alongside

[Live marketplace](https://alongside.utkarshizm.workers.dev/) · [Ranking benchmark](evaluation/README.md) · [Planner cases](planner-eval/cases.mjs) · [Deployment](DEPLOYMENT.md)

Alongside helps people in Delhi NCR find a local companion for errands, shopping and event preparation. A customer can describe a task in everyday language, review a fixed service estimate and request a visit. A coordinator offers the request to an approved companion. The customer confirms after the companion accepts.

**Pilot scope** — Six service areas, three service tiers and no online payments. Shopping expenses and travel are separate from the service fee.

## Try it in a minute

1. Open [Alongside](https://alongside.utkarshizm.workers.dev/) and choose **Help me plan**. Guests can try keyword suggestions. Sign in with GitHub for AI planning.
2. Enter “I need help comparing gaming laptops in Noida for two hours.” Select **Send to AI**.
3. Look for **Shopping expert · Electronics & appliances · Noida · 2 h · ₹799**. The catalogue determines the price.
4. Try “Actually make it four hours in South Delhi.” Check the area, duration and ₹1,499 estimate. Review the editable task text as well. It may still contain the original location and time.
5. Choose **Review in booking form** to inspect the details. Stop before submitting if you are exploring the demo.

## Two decisions, two AI pipelines

**What service does the customer need?** The [planner](lib/planner.ts) sends up to six messages to Llama 3.3 70B on Cloudflare Workers AI. It validates the returned category, tier, area and duration against the catalogue. Explicit tasks such as comparing products or coordinating vendors guide service selection. The [interface](app/VisitPlanner.tsx) asks for missing information and lets the customer edit the draft.

**Who is a good fit?** The [marketplace API](app/api/marketplace/route.ts) filters for approval, availability, scheduling conflicts and customer preferences. **Rank with AI** uses [BGE-M3 embeddings](lib/matching.ts) to compare the task with eligible companions’ categories and biographies. It reranks up to 12 candidates from the rules-based shortlist.

```mermaid
flowchart LR
    A[Customer messages] --> B[Llama structured extraction]
    B --> C[Catalogue and intent checks]
    C --> D[Editable draft]
    A -->|Basic planner| D
    D --> E[Customer review]
    E --> F[Eligible companions]
    F --> G[Rules shortlist]
    G -->|Optional| H[BGE-M3 reranking]
    G --> I[Customer preference]
    H --> I
```

The hybrid score is `0.4 × rules score + 60 × clamp(cosine similarity, 0, 1)`. Eligibility comes first. A high similarity score cannot put an excluded companion back on the shortlist. Standard recommendations remain available if AI ranking fails.

## Evaluation

Both benchmarks use synthetic examples with live Workers AI inference through a local Worker. They measure different tasks.

| Task | Baseline | Revised system |
| --- | ---: | ---: |
| Expected companion ranked first | 6/18 | **18/18** |
| Mean reciprocal rank | 0.6111 | **1.0000** |
| NDCG@3 | 0.7103 | **1.0000** |
| Recall@3 | 1.0000 | 1.0000 |
| Exact match across four planner fields | 0/12 | **12/12** |

### Ranking improved the order of the shortlist

Nine synthetic profiles covered three categories. Each target had one English and one Hindi query. The rules already placed the target in the top three every time. The hybrid ranker moved the target to first place in 12 additional cases. [Method and limitations](evaluation/README.md)

### Why the planner failed its first run

The [first run](planner-eval/results-1797752639574.json) selected Helping hand for all 12 scenarios, including an unrelated question. Area and duration were correct throughout. The one request that needed Helping hand had the wrong category, so no case matched all four fields.

I revised the extraction instructions and added explicit service rules, then replayed the original responses and [reran live inference](planner-eval/results-1797752849949.json). All 12 English, Hindi and Hinglish scenarios matched the expected fields in the final run. The cases include corrections, unsupported locations and missing details.

**Limits** — The same 12 cases guided the fix and verified it. These results measure regression coverage. They do not establish accuracy on unseen requests, production latency, booking completion or customer outcomes. The planner benchmark excludes free-text edits and the browser workflow.

## System architecture

```mermaid
flowchart TB
    UI[React and TypeScript] -->|HTTPS| W[Cloudflare Worker]
    W -->|Static files| V[Vite build]
    W -->|Authentication| O[GitHub OAuth]
    W -->|Signed session| API[Marketplace API]
    API --> DB[(Cloudflare D1)]
    API --> AI[Workers AI]
    AI --> L[Llama 3.3 70B]
    AI --> M[BGE-M3]
```

| Responsibility | Implementation |
| --- | --- |
| Requests, companion applications, operations and support | [React application](app/page.tsx) |
| Pricing, service areas, visit windows and eligibility | [Marketplace rules](lib/marketplace.ts) |
| OAuth redirects and signed sessions | [OAuth](worker/oauth.ts) · [Session validation](lib/session.ts) |
| Data storage and AI usage counters | [SQL migrations](drizzle/) |
| CI and manual production releases | [Quality checks](.github/workflows/ci.yml) · [Deployment workflow](.github/workflows/deploy.yml) |

The API enforces authorization and visit constraints. AI planning allows 12 calls per signed-in user per hour and semantic ranking allows 10. Basic masking removes common phone and email patterns before inference. Avoid entering sensitive information. Messages and profile text used for inference go to Cloudflare Workers AI.

## Local development

Use Node.js 24 and npm.

```bash
git clone https://github.com/utkarshizm/alongside.git
cd alongside
npm ci
npm run typecheck
npm test
npm run build
npm run db:local
npm start
```

Open [localhost](http://127.0.0.1:8787). The local D1 database starts empty. Public browsing needs no OAuth credentials. Wrangler may require Cloudflare authentication for the AI binding.

For local sign-in, register a separate GitHub OAuth application with callback `http://127.0.0.1:8787/auth/callback`. Copy `.dev.vars.example` to `.dev.vars`, supply the local OAuth credentials and verified administrator email, and generate a session secret with `openssl rand -hex 32`. Keep secrets out of Git. Restart Wrangler after configuration changes.

### Reproduce the evaluations

Run these offline checks from the repository root. They use mocked outputs or stored responses.

```bash
node evaluation/run.mjs
node planner-eval/run.mjs
node planner-eval/replay.mjs planner-eval/results-1797752639574.json
```

For fresh inference, authenticate Wrangler and run the commands below. These calls count toward Workers AI usage. The ranking runner replaces `evaluation/results.json` on success. The planner creates a timestamped report. Preserve any ranking results you want to keep first.

```bash
npx wrangler login
node evaluation/run.mjs --live
node planner-eval/run.mjs --live
```

### Release

GitHub Actions checks types, tests and builds on pushes and pull requests. After review, run **Deploy Alongside** on `main` to apply remote migrations and publish the Worker. Confirm the `DB`, `ASSETS` and `AI` bindings and test sign-in and a draft on the deployed site. See the [deployment guide](DEPLOYMENT.md) for account setup.

## Next validation priorities

- Evaluate unseen requests with conflicting preferences, negation and mixed-language corrections.
- Check that edits to location and duration agree with the task description throughout booking.
- Measure inference latency, fallback frequency and match acceptance with consented pilot data.
