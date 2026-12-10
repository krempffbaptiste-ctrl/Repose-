-- 0012 — security hardening
-- TOTP replay protection: the last accepted 30-second time step per user.
alter table users add column if not exists mfa_last_counter bigint;
