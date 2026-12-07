---
title: Cutting fraud detection from 12 hours to 30 minutes with rules, not machine learning
description: Why a new payments acquirer should start with written rules and a case queue, and add models later.
date: 2026-12-14
tags: [engineering]
draft: true
---

<!-- DRAFT: not published. The original note says "Check with Yokke before sharing". Set draft: false only after that. -->

In 2024 and 2025 I built a fraud detection system for card and QRIS (Quick Response Code Indonesian Standard) payments as the only engineer on the project. Before it, suspicious activity was typically found about 12 hours after it happened. Afterwards it was under 30 minutes. It did not use machine learning. It used 62 written rules and a case queue for the risk team.

This post is for teams that have just started acquiring QRIS payments and are asking where to begin. I am describing general practice, not any one company's system.

## Why rules came first

A new acquirer has little labelled fraud history. A machine learning model needs examples of fraud and of good behaviour, in volume, with reliable labels. Without that, a model gives scores nobody can explain to a merchant, a risk analyst or a regulator.

Rules have three advantages at the start:

- **You can explain them.** "This merchant had many small payments in a short window" is something an analyst can check and a merchant can answer.
- **You can ship them quickly.** One person can write, test and change rules in days.
- **They produce the labels you need later.** Every case an analyst confirms or dismisses becomes training data if you ever add a model.

I would not rule out machine learning later. I would only say it should follow, not lead.

## What made the biggest difference: speed, not cleverness

The new system monitors transactions in near real time. That matters more than it sounds: detection can never be faster than the gap between checks, so a check that runs twice a day cannot catch anything in under 12 hours. Smart rules run late are worth much less than simple rules run early.

For a QRIS acquirer, ask first: how long between a payment and the moment someone could act on it? Measure that before you write a rule.

## Practical lessons

**1. Start with a small, boring rule set.** Cover the obvious patterns: bursts of payments, repeated attempts, unusual amounts for the kind of merchant, activity at odd hours, and many payments on one account. Small merchants have simple, steady habits, so departures stand out.

**2. Give every rule an owner and a reason.** Write what it catches, why, and what an analyst should do when it fires. A rule nobody can explain gets switched off the first time it annoys someone.

**3. Build the case queue with the rules, not after.** An alert that lands in a chat channel gets lost. Analysts need a list with status, notes and a decision. The queue is also your audit trail.

**4. Track false alarms from day one.** Each week, review which rules fired most and how many of those were real. A noisy rule teaches the team to ignore alerts. Tune or retire it.

**5. Make rule changes safe.** Test a new rule against past transactions before turning it on. Run it in a "log only" mode first. Keep a record of who changed what and when. Treat rules like code.

**6. Decide what a rule is allowed to do.** Flagging for review is low risk. Blocking a payment or holding a settlement hurts real merchants if it is wrong. Start with flags, and add automatic actions only for rules you have seen perform well.

**7. Do not forget the people.** The tool only works if the risk team trusts it and uses it. Sit with them. Ask which alerts they ignore and why.

## What I would do differently

I would define "detection time" more carefully at the start: from which moment to which moment, and measured how. When one number is quoted to management, everyone needs to mean the same thing by it.

## Where to go next

Once rules, a case queue and weekly review are running, you will have confirmed cases, which are the raw material for models. You will also know which patterns rules handle badly. That is the time to ask whether a model earns its cost.

For a new acquirer serving small merchants, the first goal is simple: find the problem within minutes, and give a person the means to act on it.
