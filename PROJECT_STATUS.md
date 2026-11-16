# agri-link: project status (2026-11-16)

## Live
- API: https://agri-link-dskr.onrender.com (Render free plan, Render Postgres, 3 migrations applied)
- Web: https://agri-link-rust-psi.vercel.app (Vercel)
- Free Render sleeps when idle: open the site 10 minutes before any demo.
- Env vars on Render: DATABASE_URL, FRONTEND_URL (no trailing slash), JWT_SECRET, JWT_EXPIRES_IN=1d, ADMIN_PASSWORD, NODE_VERSION, SMTP_* and MAIL_FROM (placeholders). Never share secret values in chats or screenshots.

## Verified
- /health 200, login 401 unknown user, 400 bad email, 409 duplicate register, login 200 for a test BUYER, no password in responses.
- CORS answers with the Vercel address only.
- Logo on header and landing page.
- POST /uploads/image live: 401 without a token.

## Git
- main, last pushed: c278da2 feat(backend): POST /uploads/image validates farmer and agrovet images.
- Check Render Events shows Live after that push.

## Required product images (client request)
- Order: (1) rules DONE, (2) upload endpoint with validation DONE, (3) cloud storage, (4) form with file picker, (5) make imageUrl required in DTOs. Do step 5 last, or product creation breaks.
- Rules: backend/src/uploads/image-rules.ts, checkImage(Buffer), MAX_IMAGE_BYTES = 5 MB. Tests: npx jest src/uploads (6 pass).
- Endpoint: backend/src/uploads/uploads.controller.ts and uploads.module.ts. Returns { type, size } only. Stores nothing yet.
- Tests: source ~/agri-test.sh then source ~/agri-upload-test.sh (outside the repo, in home folder). JOHN is a FARMER, MARY is a BUYER. Oversize returns 413.
- Render disk is wiped on redeploy: production needs Cloudinary or similar. Needs an account and internet. Check the free plan limits yourself first.
- Known limit: only the first bytes are checked, so junk after valid bytes still passes.
- helmet default blocks cross-origin images if served from the backend's own disk (dev only).
- Existing: Produce.imageUrl and AgrovetProduct.imageUrl are optional strings; both DTOs use @IsUrl and accept any URL.

## Known gaps and notes
- No Payment model: commission, subscriptions and featured listings need payments (M-Pesa) first.
- Client revenue wishes: commission 1-3%, agrovet, supplier and buyer subscriptions, delivery commission, featured ads, market reports, lender/insurer referrals.
- Forgot password: emails cannot send on Render free (SMTP ports blocked). Skip it in demos.
- Unknown: whether an ADMIN account exists on the live database.
- Do not run npm run build while npm run dev is running (causes ./948.js error). Delete frontend/.next if it happens.
- Code goes in the editor; only commands go in the terminal. Never create backend files inside frontend (it breaks the frontend build).
- VS Code Problems shows 1 item on tsconfig.json: message not seen, build passes.
- Two img warnings in marketplace and shop pages: harmless, fix later with next/image.
- OrderItem.produceId is optional: check delete behaviour before enforcing hide-not-delete.
- Client has not replied to the demo message (as of 2026-11-14).

## Open questions for Brian
- Why 401 for an unknown user but 500 for a real one with a bad expiresIn?
- Why does next/image want the real width and height?
- Why did build plus dev break the page?
- Why keep the size check in both the interceptor and checkImage?

## Next step
Read Cloudinary free limits, create the account, add the three values to backend/.env and Render. Then the storage call in the upload endpoint (predict first, then review).
