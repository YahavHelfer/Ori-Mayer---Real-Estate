# Ori Mayer Real Estate release plan

## Baseline and scope

The original GitHub head is `2f1e478df90b3aa42fbd12b2c4e663e3a5cb1bb9`. The public domain points to `ori-mayer-frontend.onrender.com`. The backend public endpoint at `ori-mayer-real-estate.onrender.com` reported 84 catalog entries and 82 unique serials. The colliding serials were 55 and 57. The sales API did not expose property creation or publication dates. The Render deployed commit and Git branch settings require dashboard access.

## Render Preview

Create isolated services for the candidate branch. Use `backend` as the API root and `frontend` as the Next.js root. Set the frontend API URL to the Preview backend. Put the Preview frontend origin on the backend allowlist through `PREVIEW_ORIGIN`. Configure the provider-approved proxy-hop count only after verifying how Render populates forwarded headers for the service.

Keep the CRM as the catalog source. Use an approved read-only feed or a sanitized XML snapshot for Preview. Configure a mailbox and SMTP credentials dedicated to tests. For restart recovery on a service with a mounted private persistent disk, set `CATALOG_SNAPSHOT_PATH` to a writable path on that disk. The code otherwise keeps the last valid snapshot in process memory. Keep the Preview domain out of public indexing at the hosting layer.

## Identity and acceptance

Conflicted serials are held out of link generation, picture association, inquiry association and the sitemap. Their entries remain visible in the catalog. Their previously shared paths show a contact fallback. They need the provider's immutable listing key and the matching picture foreign key before publication of new detail links. Preserve existing unique paths and add redirects only where a single original listing can be demonstrated.

Exercise both inquiry forms against the test mailbox. Confirm the response follows SMTP acceptance and that the message references the same listing as the page. Verify filter URLs by opening them in a separate session. Compare mobile and desktop Lighthouse before and after with matching throttling and sample routes. Assess field LCP, INP and CLS independently if the origin has enough data.

## Production and rollback

Before promotion, record both live Render deployment IDs and commits, service roots, proxy configuration and the active DNS/domain mapping. Production promotion requires explicit approval. If rollback is needed, restore the previous verified frontend deployment and then the previous verified backend deployment as a pair. Check the home page, sale and rental catalogs, detail URLs and sitemap after rollback. Revalidate cached affected routes through the approved hosting workflow. The CRM is read-only in both versions.

## Organic landing pages

Validate inventory and demand for Tel Aviv sales and rentals first. Then evaluate Neve Avivim, Kokhav HaTzafon and Ramat Aviv based on recurring stock and original local information from the office. A page should contain a useful current selection, area-specific guidance and links to relevant listings. Publish luxury pages after defining an editorial selection with the office. Keep URL-filtered variants canonicalized to the relevant catalog until a distinct landing page is justified.

## Final acceptance gates

The Render dashboard was checked during acceptance. The existing frontend rollback target is
`2f1e478df90b3aa42fbd12b2c4e663e3a5cb1bb9` and the existing backend rollback target is
`e4ed6dc37d0cf0c943528ca2142bd2e2ca3c6c1a`. Do not merge or deploy without explicit approval.

The production feed probe returned HTTP 200 in 1.08 s with 84 records (32 archived), 82 numeric serials,
84 serial/action keys and 835 image rows across 78 attached listing groups. The only colliding serials
were 55 and 57. Six records had no image group. Seven prices, one street, two neighborhoods, two room
counts, seven areas and ten descriptions were absent in the source. Missing values must remain absent
until corrected in the authoritative source. The probe did not expose credentials or record content.

| Old public URLs | Candidate behavior |
| --- | --- |
| Existing unambiguous numeric IDs | Retain the same path and canonical |
| /properties/55 | Choice page, noindex, follow, omitted from sitemap |
| /properties/57 | Choice page, noindex, follow, omitted from sitemap |
| /properties/sale-55 and /properties/rent-55 | Separate canonical pages when present in CRM |
| /properties/sale-57 and /properties/rent-57 | Separate canonical pages when present in CRM |
| Qualified alias for an unambiguous listing, with matching action | One 301 to numeric canonical |
| Missing or incompatible identity | 404 on a healthy feed, 503 when absence cannot be established |

Availability changes within an action family keep the qualified ID. A sale-to-rental change is a change
of listing identity for an ambiguous serial. The feed exposes no immutable cross-action key. Require a
reviewed explicit mapping from CRM with a verified replacement before redirecting across action families.
Only treat a listing as permanently gone after CRM confirmation. Do not infer permanence from failed
refreshes or missing individual records. Record a 410 or a direct 301 only after that review.

Production must have a separately verified persistent snapshot mount before release. The live backend
reported that no snapshot path is configured. A local file in an ephemeral Render filesystem does not
satisfy the gate. Verify a fresh snapshot, restart the candidate only, disconnect the fixture feed,
confirm the snapshot serves, then restore the fixture feed and verify recovery. The public preview uses
synthetic data and must remain noindexed and disconnected from the production CRM and lead sink.

Release only after final CI and isolated production-equivalent CRM/SMTP checks are green. Record
Render settings and deployment IDs. Verify the old frontend against the candidate backend before
switching. Promote the backend first only if the old frontend and old bookmark routes work against it.
Otherwise pre-stage paired services before switching, with no DNS change implied. Check catalog counts,
a known sale and rental including 55 and 57, photos, canary inbox, sitemap, robots, canonicals and
availability after each step. Do not send a test to the live lead inbox.

Stop or roll back on an empty catalog, a listing or photo associated with the wrong record, failed
controlled callback, sustained 5xx, a broken primary route, a blocked production index or materially
degraded availability. If both services were promoted, restore the old frontend, then the old backend.
If only the backend was promoted, restore it alone. Verify the restored pair and alert the owner.

## SMTP and durable snapshot release gates

The production SMTP relay is SendGrid on port 587 with the literal username `apikey`.
The connection reached the authentication stage and returned 535. Confirm the account and sender
status, then create a restricted Mail Send API key in SendGrid. Enter the key directly as the SMTP
secret in an isolated service with an approved test recipient. Never paste it into logs, GitHub,
or chat. Verify SMTP authentication and inbox receipt for one sale and one rental before obtaining
separate approval to update production configuration. External SMTP destinations require TLS.

The backend accepts an optional file path on a verified persistent mount. A successful response from
`/api/health` means some catalog is available. The health response distinguishes CRM vs snapshot,
records the time of the last successful feed, and flags snapshot write and refresh failures. Treat
a stale snapshot or a failed write as degraded. The local acceptance test uses fresh Node processes
and replaces the executable directory while retaining the snapshot volume. This is a redeploy
simulation and must be repeated on the chosen Render storage before GO. An ephemeral service
filesystem is insufficient.

Render Disk is compatible with the file adapter, but attaching a disk can add cost and replaces
zero-downtime deploys with a stop/start transition. A private managed object store keeps compute
stateless, but needs separately authorized provisioning, quota confirmation, access controls and
an adapter. Use the file adapter on a pre-existing durable mount if one is available. Do not
provision a paid volume or store production data in public CI or the synthetic Preview.
