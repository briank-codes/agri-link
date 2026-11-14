# agri-link: project status (2026-11-14)

## Live
- API: https://agri-link-dskr.onrender.com (Render free plan, Render Postgres, 3 migrations applied)
- Web: https://agri-link-rust-psi.vercel.app (Vercel)
- Free Render sleeps when idle: open the site 10 minutes before any demo.
- Env vars on Render: DATABASE_URL, FRONTEND_URL (no trailing slash), JWT_SECRET, JWT_EXPIRES_IN=1d, ADMIN_PASSWORD, NODE_VERSION, SMTP_* and MAIL_FROM (placeholders). Never share secret values in chats or screenshots.

## Verified
- /health 200, login 401 for unknown user, 400 for bad email, 409 for duplicate register, login 200 for a test BUYER, no password in responses.
- CORS answers with the Vercel address only.

## Git
- main, last pushed: e09bb4a (landing page logo).
- Local only (ahead 1): 1950208 chore(backend): add @types/multer.

## In progress: required product images
- Plan order: (1) rules, (2) upload endpoint, (3) cloud storage, (4) form, (5) make imageUrl required in DTOs. Do not do step 5 early, or product creation breaks.
- Render disk is wiped on redeploy: production needs Cloudinary or similar.
- backend/src/uploads/image-rules.ts: checkImage(Buffer) with PNG, JPEG and WebP signatures, 5 MB limit. VERIFY it is saved (wc -l).
- Tests to write: backend/src/uploads/image-rules.spec.ts.
- helmet default blocks cross-origin images when served from the backend's own disk (dev only).

## Known gaps and notes
- No Payment model: commission, subscriptions and featured listings need payments (M-Pesa) first.
- Client revenue wishes: commission 1-3%, agrovet, supplier and buyer subscriptions, delivery commission, featured ads, market reports, lender/insurer referrals.
- Forgot password: emails cannot send on Render free (SMTP ports blocked). Skip it in demos.
- Unknown: whether an ADMIN account exists on the live database.
- Do not run npm run build while npm run dev is running (causes the ./948.js error). Delete frontend/.next if it happens.
- Two img warnings in marketplace and shop pages: harmless, fix later with next/image.
- OrderItem.produceId is optional: check delete behaviour before enforcing hide-not-delete.

## Open questions for Brian
- Why 401 for an unknown user but 500 for a real one with a bad expiresIn?
- Why does next/image want the real width and height?
- Why did build plus dev break the page?

## Next step
git status, verify image-rules.ts, write the spec, then the upload endpoint.
