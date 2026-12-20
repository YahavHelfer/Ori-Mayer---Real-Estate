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
