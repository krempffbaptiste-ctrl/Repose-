# RIPOSE — Pre-production validation checklist

Nothing below is done yet unless it is ticked. Every item needs a named owner and evidence (document, report or ticket) before the first real opening.

## Legal & company
- [ ] Legal notice (`/legal/mentions`): company name, form, capital, RCS/SIREN, address, publication director, host. The fields marked “[à compléter]” must be filled.
- [ ] Terms of sale/use (`/legal/terms`) reviewed by a lawyer: cancellation, refunds, liability, house rules, minors.
- [ ] Seller details on invoices (VAT number, legal mentions); VAT rates per service and country confirmed by an accountant.
- [ ] Regulatory status of each site: public-access building (ERP) category and safety commission, hygiene rules for showers/toilets, any accommodation classification for sleep cabins.
- [ ] Franchise disclosure document (Loi Doubin) before any franchise contract.
- [ ] Insurance: civil liability, property, cyber, operating loss.

## Privacy (GDPR)
- [ ] DPO appointed (or a documented decision that none is required).
- [ ] Processing register (art. 30) covering accounts, bookings, payments, access logs, support, BUSINESS, AI, health scheduling.
- [ ] DPIA for access control, health scheduling, BUSINESS insights and any CCTV.
- [ ] Privacy policy (`/legal/privacy`) and cookie policy finalised; retention periods implemented.
- [ ] DPAs signed with every processor (hosting, Stripe, email, Sentry, AI, maps).
- [ ] Data-subject request procedure tested (export, deletion, rectification).
- [ ] Breach procedure (72 h notification) written and rehearsed.

## Health
- [ ] Confirm the MVP holds scheduling data only. **HDS-certified hosting is required before storing any medical data**, including teleconsultation and documents.
- [ ] Practitioner verification procedure documented (RPPS/ADELI or local equivalent) and evidence retained.
- [ ] RIPOSE AI wording reviewed: no diagnosis, no prescription.

## Payments
- [ ] Stripe account verified; webhook tested in test mode; live keys enabled only after sign-off.
- [ ] PCI DSS SAQ A confirmed (hosted checkout, no card data).
- [ ] Refund and chargeback procedures.

## Security
- [ ] External penetration test (web, API, device API) with critical and high findings fixed.
- [ ] Production secrets generated, stored in a secret manager, with a rotation procedure.
- [ ] `ALLOW_DEMO_ACCOUNTS=false`; no seed data in production.
- [ ] Sentry scrubbing verified (no tokens, PINs, health data or emails in events).
- [ ] Dependency audit and update policy; CI green.
- [ ] Admin accounts with MFA enforced.

## Physical safety & IoT
- [ ] Mechanical free egress verified on every door, independent of power, network and payment.
- [ ] Certified lock and controller hardware selected; real `IoTAdapter` implemented, tested on a bench, then on site.
- [ ] SOS chain tested end to end, including a non-IT fallback.
- [ ] No camera in any private space (verified on site).
- [ ] Fire safety, emergency lighting and evacuation plans approved locally.
- [ ] Staff trained: first aid, SOS, assisted access, cleaning checklist.

## Quality
- [ ] Accessibility audit WCAG 2.2 AA by an external auditor; accessibility statement published.
- [ ] Load test of booking, availability and device verification at the expected peak (×3).
- [ ] Restore drill completed (BACKUP_RESTORE.md); RPO/RTO recorded.
- [ ] Monitoring and alerting: `/api/health`, cron tick success, error rate, payment webhook failures.
- [ ] FR/EN content proofread; other locales reviewed by native speakers before being enabled.

## RIPOSE CONNECT (before opening direct orders)
- [ ] Company registered; seller details entered in `/admin/connect/settings`.
- [ ] Terms of sale, rental contract, warranty and take-back obligations (WEEE, furniture) validated by counsel; `/connect/cgv` updated from draft.
- [ ] Final prices confirmed product by product (purchase, rental, options), VAT rate checked for each country served.
- [ ] Product conformity file complete (stability, fire, electrical, CE marking where it applies) before a product becomes `available`. No certification is displayed until the document exists.
- [ ] Real photographs replace the 3D concept renders.
- [ ] Physical stock counted and entered; carrier rates agreed and entered.
- [ ] Stripe account verified, live keys and webhook set, one real low-amount order and refund tested.
- [ ] `RESEND_API_KEY` and the sending domain configured: without it no quote or invitation email leaves the site.
- [ ] Works council and DPO consulted by customers where the cocoon module is used by employees.

## Go-live
- [ ] The location record has the demo flag removed and `status = open` set with explicit confirmation.
- [ ] Founder sign-off recorded.
