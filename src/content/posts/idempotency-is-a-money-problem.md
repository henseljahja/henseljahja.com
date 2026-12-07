---
title: Idempotency is a money problem
description: A retried request is how a customer gets charged twice. Here is the pattern I use to make payment APIs safe to retry, and the one test that proves it.
date: 2026-12-07
tags: [engineering]
---

In most software, a request that runs twice is a small bug. In payments, it's a customer who has been charged twice and a support ticket that takes three people to close.

Retries are not rare. Networks time out, mobile apps resend when the screen freezes, and partners deliver the same callback three times to be safe. You can't stop any of that. What you can do is make sure that the second, third and tenth copy of a request changes nothing.

That property is called idempotency: doing the same thing again has the same effect as doing it once.

## Where duplicates come from

Three places produce nearly all of them:

- **The client retries after a timeout.** Your server finished the work, but the response never arrived. The client can't tell "failed" from "succeeded but I didn't hear back", so it sends the request again.
- **A partner redelivers a callback.** Most payment partners promise to deliver each notification at least once. In practice that means sometimes twice.
- **Your own system retries.** A queue consumer crashes after doing the work and before acknowledging the message, so the message comes back.

In all three cases the sender is behaving correctly. The duplicate is your problem to absorb.

## The pattern

I use four parts together. Each one covers a gap the others leave.

**1. The client sends an idempotency key.** Every request that moves money carries a unique key that the client generates once and reuses on every retry of that same operation. For partner callbacks, the partner's own event or transaction ID plays this role.

**2. The database has the final say.** A unique constraint on the key means a second insert fails, whatever the application code was thinking at the time. Application-level checks ("look it up first, then insert") have a gap between the look and the insert, and two requests can both fit through it. A constraint has no gap.

**3. A short lock stops two copies racing.** If the original and the retry arrive within milliseconds of each other, both may start work before either has written anything. A short-lived lock on the key, in Redis for example, makes the second one wait or return early. The lock is an optimisation. The constraint is the guarantee, so the system stays correct even if the lock expires or Redis is down.

**4. A repeat gets the stored response.** When a key has been seen before, return the original result, not an error. The client that retried after a timeout needs to learn that the payment went through. Telling it "duplicate request" leaves it guessing.

## What people get wrong

- **Treating the lock as the guarantee.** Locks expire, and a slow request can outlive its lock. Without the database constraint underneath, a duplicate still gets through on a bad day.
- **Generating the key on the server.** A key made on the server is new for every request, including retries, so it identifies nothing.
- **Reusing one key for different requests.** If the same key arrives with a different amount, that's a client bug. Reject it loudly. Don't quietly return the old response.
- **Forgetting the downstream call.** Your API can be perfectly idempotent and still call a bank twice. Pass a key to every system downstream that accepts one.

## The test that matters

Unit tests on the happy path won't find these bugs. This one will:

> Send the same request 50 times, concurrently and in random order. Afterwards, the ledger must contain exactly one entry.

Run it against a real database, not a mock, because the constraint is the thing under test. For callbacks, replay each event several times and mix in events that arrive out of order, such as a refund notification that lands before the payment it refers to.

If that test passes every time, retries are no longer something to worry about. If it fails once in a hundred runs, there's a race, and it will happen in production on the busiest day of the year.

## Where to start

If a payment API has none of this, add the unique constraint first. It's one migration, and it turns silent double charges into visible errors. The key, the lock and the stored response can follow in that order.
