# agri-link status (2026-10-28)

## Done
- Auth, farmer produce, buyer marketplace, orders (farmer/buyer), admin users, notifications, prod build passing
- Agrovet: AgrovetProduct type, nav links, products page (list, hide/show, delete), product form wired in (Add/Edit)
- Password show/hide toggle in login, register, reset-password (tsc OK, pushed in abaefb6)

## Unverified (browser tests, do first)
- /agrovet-products as dan@agrovet.test: add, edit price, hide, delete
- Show/Hide on /login, /register, /reset-password: reveals password, does not submit form

## Half-done
- AGROVET access to /orders (nav link added, page not checked for the role)
- Farmer agri-inputs shop page (not started)

## Next step
1. Browser tests above
2. Farmer shop page (copy /marketplace pattern, GET /agrovet-products)
3. Orders for agrovets (slow lane: status rules, you write first)

## Notes
- Test logins: dan@agrovet.test, eve@agrovet.test (Passw0rd!), via agri-agrovet-test.sh
- Product update is PUT, not PATCH. Price is a string from the API; send numbers.
- Open explain-backs: why the page calls /agrovet-products/mine; what flipping { ...dto, agrovetId } does
- Demo: mid-November 2026
