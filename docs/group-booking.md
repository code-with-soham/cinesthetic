# CINESTHETIC booking demonstration

This release uses Razorpay Test Mode. No additional keys, external services or manual migration are required for an installation that already supports test checkout and MongoDB transactions.

## Run a demonstration

1. Sign into the admin account. Open Admin Studio → Simulator. Choose One seat, B7 and 100 requests. Run the simulation. Compare the number of successful holds with the final stored owner. Repeat with Shared seat and Separate pairs. The simulator runs the normal hold function on an isolated collection. It uses generated IDs. The seat label identifies a position in the demonstration only.
2. In two separate browser profiles, sign into different customer accounts. Choose the same future show and the same block of seats. Continue to checkout in the first window. In the second window, wait for the inventory refresh or press Continue to Checkout. Select an alternative to request a new hold. Return from checkout to release the seats. Alternative prices exclude food and the regular checkout fee.
3. Open Book Tickets for an event with published seats. Choose Start a group. Copy the invite link into the second browser. Join, vote and enter budgets that cover a ticket and the ₹4.50 fee. Use different votes to demonstrate the tie rule. The host selects Find seats together and reviews the proposed block. Only Reserve starts checkout.
4. Each member pays separately using the simulated Netbanking success flow. The first member waits for the last payment. Check Tickets in each profile for distinct QR passes. For a cancellation demo, start another group, pay one share and cancel checkout before the deadline. Review the refund status in the room and the test dashboard.

## Rules and limitations

- A planning link is a private invitation. Any signed-in customer with the link may join until the host reserves or voting closes after 24 hours. Members see first names and vote completion. They see vote totals per screening. Each member sees only their own budget, booking ID and payment status, plus the group's paid count and individual paid indicators.
- Groups have 2–8 members with one seat each. Show votes are ranked by popularity, then earlier start. Only voted shows are considered. The matcher honours the lowest individual budget, exact seat adjacency, tier boundaries and the centre aisle on rows of at least 12 seats. A room may exceed the largest contiguous block in a theatre. Choose another show if no block fits.
- Each member has their own order, fee and pass. Group checkout is tickets-only. Individual bookings retain the regular add-ons and promotional codes. Members have up to five minutes, ending before the screening. During checkout any member may cancel for everyone. After confirmation each member controls their own ticket.
- Room status refreshes about every five seconds while the page is visible. Seat maps refresh every eight seconds. Writes always recheck inventory. Displayed seat suggestions do not guarantee a hold.
- The API checks outstanding group orders and retries unsent refunds every 15 seconds while running. The gateway lookup backs off and stops after approximately 24 hours past expiry. Configure the existing signed Razorpay webhook for captured payments and processed or failed refunds. A sleeping instance resumes checks on wake. Investigate failed or unresolved refunds in the test dashboard. Do not use live funds.
- The simulator is admin-only, allows one active run per API process and retains the latest result in memory. Run it on the current single-instance deployment. The test collection has a ten-minute TTL index in addition to immediate cleanup. Results include database latency and use the same cluster resources as the API. Run small tests during busy periods.

## Verification

Run `npm --prefix backend test`, `npm --prefix frontend test` and `npm --prefix frontend run build`. Integration tests use a temporary MongoDB replica set and stub the payment provider. They require no Atlas writes. A real test-gateway exercise requires the configured Razorpay test account.
