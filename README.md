# Alongside

**A bilingual Delhi NCR marketplace for booking local help with shopping, errands and special occasions.**

[**Explore the interactive demo**](https://alongside.utkarshizm.workers.dev/?demo=1) · [Live marketplace](https://alongside.utkarshizm.workers.dev/) · [Evaluation](#evaluation) · [Run locally](#run-locally)

> “Compare laptops for programming and long battery life.”

Three companions cover the right area and service. The most experienced specializes in phones. Another has three years of experience comparing laptops. Who should appear first?

Alongside uses eligibility rules to build a shortlist, then compares the task with each shortlisted profile using BGE-M3 embeddings. On [18 synthetic English and Hindi requests](#companion-ranking), the hybrid ranker placed the labeled specialist first **18 times**, up from **6** with rules alone.

The live service is a team-operated pilot. A coordinator offers the request to a companion, and the customer confirms after the companion accepts.

## Try it without signing in

1. Open [Matching](https://alongside.utkarshizm.workers.dev/?demo=1) and select **Laptop**. Compare Isha Kapoor, the rules-based choice, with Aarav Mehta, the laptop specialist selected by the hybrid ranker.
2. Switch to **हिन्दी** and select four hours. The service estimate changes to ₹1,499.
3. Choose **Simulate request**, open **Visit progress** in **Visits** to inspect the current step, then choose **View analytics**. The 30-day total moves from 51 to 52. Cancel the sample in **Visits** to see the cancellation count change.
4. Select **Reset demo** to restore the original data.

The [guest demo](app/GuestDemo.tsx) runs in the browser with 12 fictional profiles and 163 sample visits. Matching replays recorded first choices from a nine-profile benchmark. It makes no live model calls, sends no messages and creates no production bookings.

## How the marketplace works

| Area | Implementation |
| --- | --- |
| Conversational planning | [Visit planner](app/VisitPlanner.tsx) collects up to six messages and displays editable visit details. Guests can use English keyword suggestions. Signed-in customers can request AI assistance in English, Hindi or Hinglish. |
| Matching | [BGE-M3 reranker](lib/matching.ts) compares the task with profiles. **Why this match?** shows eligibility reasons and the components of the score for reranked candidates. |
| Pricing | [Service catalogue](lib/marketplace.ts) calculates a package estimate and effective hourly rate. Shopping and travel costs are separate. The pilot collects no online payments. |
| Booking | [Marketplace API](app/api/marketplace/route.ts) checks permissions and overlapping visits. Customers and companions can message each other after confirmation. Reviews follow completion. |
| Operations | [Admin reports](app/OperationsReport.tsx) cover 7, 30 or 90 days of requests, status, demand, ratings and estimated service value. Current-hour AI counters include failed attempts that consumed quota. |
| Customer interface | Switch between [English and Hindi](lib/locale.ts), select one of six areas on a [schematic map](app/VisitUI.tsx) and track a request through its current stage. Guest demo and reporting screens remain primarily in English. |
| Appearance and loading | [Settings](app/appearance.tsx) offer light, dark and system themes. Supporting browsers animate the change unless reduced motion is enabled. Loading placeholders cover profiles, requests and analytics. |

## Architecture

React and TypeScript power the interface. Vite builds the client, a Cloudflare Worker serves the API, and D1 stores marketplace records. [Drizzle migrations](drizzle/) version the schema.

```mermaid
flowchart TD
    Entry["React and Vite"] --> Guest["Guest demo"]
    Guest --> Samples["In-memory samples and recorded rankings"]
    Entry --> App["Marketplace"]
    App --> Worker["Cloudflare Worker"]
    Worker --> OAuth["GitHub OAuth and signed sessions"]
    Worker --> API["Marketplace API"]
    API --> DB[("Cloudflare D1")]
    API --> Planner["Llama 3.3 70B"]
    API --> Ranker["BGE-M3 embeddings"]
```

The [Worker](worker/index.ts) serves the React build and routes authentication and marketplace requests. [OAuth](worker/oauth.ts) uses state and PKCE. The server checks [signed sessions](lib/session.ts) and administrator access. Production and demo data follow separate paths.

### From a message to a draft

The [planner](lib/planner.ts) asks Llama 3.3 70B for service tier, category, area and duration, then checks the response against the catalogue. Explicit intent guides tier selection. Comparing products calls for a shopping expert, while coordinating multiple vendors calls for a preparation pro. The model cannot set prices or submit a booking.

For example, “Compare laptops in Noida for two hours” produces a ₹799 expert estimate. “Actually make it four hours in South Delhi” changes it to ₹1,499. The [chat helper](lib/visitChat.ts) updates common location and duration phrases. Customers review changes because ambiguous wording and manually edited descriptions can remain out of sync.

### From eligible profiles to ranked results

```mermaid
flowchart TD
    R["Request"] --> F["Approval, availability and schedule checks"]
    F --> E["Area, service, language and optional preference filters"]
    E --> S["Rule score and shortlist"]
    S --> A["First 12 eligible profiles"]
    S --> B["Remaining profiles in standard order"]
    A --> C["BGE-M3 task similarity"]
    C --> D["Hybrid order and score breakdown"]
    D --> U["Customer reviews options"]
    B --> U
```

When a signed-in customer selects **Rank with AI**, the server checks scheduling conflicts. If at least two candidates qualify, the top 12 by rule score are eligible for semantic comparison. Each profile’s category list and biography are embedded alongside the request.

```text
profile points = 0.4 × rule score
task points    = 60 × clamp(cosine similarity, 0, 1)
ranking score  = profile points + task points
```

The explanation reuses the score components without a second inference call. Points determine ordering. They do not express the probability of a successful visit. If inference fails, the interface can show standard matches and indicate that timing still needs verification.

### Failure handling

The [API](app/api/marketplace/route.ts) tracks hourly usage in D1 for each signed-in user. It allows up to 12 planner attempts and 10 semantic ranking attempts per hour. With fewer than two eligible profiles, the API skips ranking inference. Ranking times out after eight seconds. Customers can continue with the standard order or use the basic planner when AI is unavailable.

## Evaluation

Both evaluations used synthetic data and live Cloudflare Workers AI inference through a local Worker. They measure separate tasks.

### Companion ranking

| Metric | Rules | Hybrid |
| --- | ---: | ---: |
| Correct first choice | 6/18 | **18/18** |
| Mean reciprocal rank | 0.6111 | 1.0000 |
| NDCG@3 | 0.7103 | 1.0000 |
| Recall@3 | 1.0000 | 1.0000 |
| Precision@3 | 0.3333 | 0.3333 |

The [18 requests](evaluation/cases.mjs) pair English and Hindi queries for nine profiles across three categories. Both methods already placed the target in the top three every time. Semantic ranking improved the first choice in 12 cases. With one relevant profile per query, precision at three could reach only one third.

Local round-trip latency was **1.082 s p50** and **3.872 s p95**. With 18 observations, the nearest-rank p95 is the slowest request. [Benchmark design and limitations](evaluation/README.md)

### Booking extraction

| Exact matches | Initial run | After prompt and rule changes |
| --- | ---: | ---: |
| Service tier | 1/12 | 12/12 |
| Category | 11/12 | 12/12 |
| Service area | 12/12 | 12/12 |
| Duration | 12/12 | 12/12 |
| All four fields together | **0/12** | **12/12** |

The [initial run](https://github.com/utkarshizm/alongside/blob/74ffdb4/planner-eval/results-1797752639574.json) assigned Helping hand to every scenario, including an unrelated question. The only request that needed that tier had a category error. This explained the zero exact matches despite correct locations and durations.

The [follow-up run](https://github.com/utkarshizm/alongside/blob/74ffdb4/planner-eval/results-1797752849949.json) used a revised prompt and explicit service-selection rules. The [12 cases](planner-eval/cases.mjs) cover English, Hindi, Hinglish, corrections and missing or unsupported details.

These same examples guided development and regression testing. The results do not establish accuracy on unseen requests, production latency or real customer outcomes. A larger held-out set should include ambiguous requests, conflicting preferences and task changes.

## Booking lifecycle

The [timeline](app/VisitUI.tsx) shows the current step and explains what happens next. Clicking a step previews its description. Only permitted actions in the marketplace API can change a real request.

```mermaid
flowchart TD
    R[Requested] -->|Coordinator sends offer| O[Offered]
    O -->|Companion declines| R
    O -->|Companion accepts| A[Awaiting confirmation]
    A -->|Customer confirms| C[Confirmed]
    C -->|Companion checks in| I[In progress]
    I -->|Companion finishes| D[Completed]
```

Customers can cancel before check-in. A coordinator can decline a pending request. The timeline shows cancelled and declined requests as closed.

## Run locally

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

Open the [local guest demo](http://127.0.0.1:8787/?demo=1) or [local marketplace](http://127.0.0.1:8787/). A fresh local database starts empty. Guest demo data stays separate.

<details>
<summary>Configure local sign-in and AI</summary>

Register a separate GitHub OAuth application with callback `http://127.0.0.1:8787/auth/callback`. Copy [.dev.vars.example](.dev.vars.example) to `.dev.vars` and set the local client ID, client secret and verified administrator email. Generate a local session secret with `openssl rand -hex 32`. Keep secrets out of Git and restart Wrangler.

The production Worker uses `DB`, `ASSETS` and `AI` bindings. Local-only development may lack AI access. Remote inference can consume Cloudflare quota. Basic masking removes common contact patterns before inference. Avoid sensitive information in requests and bios.

</details>

### Reproduce the checks

The [test suite](tests/) covers translations, form values, booking timelines, themes, authentication, API authorization, booking transitions, matching, chat corrections, reporting and demo isolation. The following offline commands use mocked outputs or stored responses.

```bash
node evaluation/run.mjs
node planner-eval/run.mjs
node planner-eval/replay.mjs planner-eval/results-1797752639574.json
```

For fresh inference, authenticate Wrangler. Both live runs consume Workers AI usage and may incur charges. The ranking runner overwrites `evaluation/results.json` after a successful run. Preserve any previous report first. The planner runner writes a new timestamped report.

```bash
npx wrangler login
node evaluation/run.mjs --live
node planner-eval/run.mjs --live
```

### Release

[GitHub Actions](.github/workflows/ci.yml) runs type checks, tests and a production build on pushes and pull requests. For a release, manually run [Deploy Alongside](.github/workflows/deploy.yml) on `main` to apply D1 migrations and publish the Worker. See [deployment instructions](DEPLOYMENT.md).
