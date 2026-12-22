# RIPOSE — User guide

> All locations are fictitious demonstration sites, and payments run in sandbox unless the deployment says otherwise. A "Démo fictive" label and sandbox badges are shown wherever this applies.

## Account (RIPOSE ID)
- **Create an account** at `/auth/register`, then sign in at `/auth/login`.
- **Security** (`/account/security`): change your password, turn on two-step verification (TOTP app), and see or revoke active sessions.
- **Privacy** (`/account/privacy`): manage consents (with history), download all your data as JSON, or delete your account. Deletion anonymises your profile and keeps invoices with an anonymised buyer, as required by law. It is refused while you have upcoming bookings.
- **Wallet** (`/account`): upcoming bookings, access codes, subscription, rewards. Other sections: bookings, invoices (printable), notifications, favourites, sport goals, health appointments, company account.

## Booking
1. **Choose a place** at `/explore` (map and list) or go straight to `/book`.
2. **Pick the slot:** location → service → date and duration → slot. Prices come from the location's price rules.
3. **Review the summary,** then either confirm and pay, or add to the cart. A cart holds items from one location only.
4. **Pay.** Your slot is held for 10 minutes while you pay. In sandbox mode the checkout page simulates success or failure; no money moves.
5. **Find the booking** under `/account/bookings`, where you can cancel (free until the cutoff shown), leave a review or report a problem.

Other ways to book:
- **RIPOSE PASS** (`/pass`): plans and prices are hypotheses under study. Included sanitary accesses are bounded per month.
- **Company account:** if your employer invited you, use “Pay with company account” in the cart. See `/corporate` for your remaining allowance.

## Access
- `/access` shows your active access codes. Each has a QR code that refreshes every 60 seconds and a 6-digit PIN as a fallback.
- Codes are valid only for their time window and their door, and most are single-use.
- **You can always leave a space without a code, a payment or a connection:** exits are mechanical.
- In a sleep cabin, `/cabin/<item>` lets you adjust light, temperature, sound and alarm, and end your session. These controls are **simulated**: no hardware is connected.

## RIPOSE AI
At `/ai`, describe what you need, for example: “My flight leaves in four hours. I'd like to sleep 90 minutes, shower, eat and work for an hour.”

The assistant proposes a plan from real availability and prices, and flags anything it can't fit. Nothing is booked until you confirm, and payment remains a separate step.

The assistant:
- does not give medical advice;
- uses an external AI provider only if the deployment enables one **and** you gave the `ai_assistant` consent. Otherwise it understands requests locally.

## Health
`/health` lists verified practitioners (fictitious in the demo).

- Booking requires explicit health-data consent.
- Only scheduling data is stored; there are no medical records.
- Your employer can never see health appointments.

## Food
`/food`: order ahead with click & collect. You get a pickup QR code. Unpaid orders are released automatically.

## RIPOSE CONNECT (organisations)
1. Choose one or more cocoons at `/connect/catalogue`, then use the configurator or the short quote form. No account is needed: keep the link of the request.
2. Create an account to keep quotes, orders, invoices, contracts and maintenance requests in **My space** (`/connect/espace`).
3. Invite colleagues: managers can buy; members can book a cocoon (30-minute slots) and report a problem. Nobody sees who booked a slot.

## Support
- `/support`: open a ticket, signed in or not.
- `/faq`: frequently asked questions.
- `/status`: what is real, simulated or planned.
