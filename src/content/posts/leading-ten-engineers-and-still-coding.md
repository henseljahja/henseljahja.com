---
title: Leading 10 engineers and still writing code
description: Five habits that let me manage a team and stay hands-on without becoming the bottleneck.
date: 2026-12-21
tags: [engineering, life]
---

I lead 10 engineers who run more than 12 production systems, and I still write code most weeks. People ask whether that's sustainable. It is, as long as I follow a few rules about which code I write and when.

The danger isn't that a manager who codes writes bad code. It's that the team ends up waiting for them. Every rule below exists to stop that.

## 1. I take the work nobody else can start yet

A new integration where the partner's documentation is still wrong. A design spike to find out whether an idea survives contact with real data. The root cause of an incident that crossed three systems.

This work has two things in common. It needs context from many meetings, which I have and the team shouldn't need. And nobody is blocked if it slips by three days.

I never take the critical path of a sprint. My calendar makes me the least reliable person to depend on for a deadline. A feature that must ship on Friday belongs to someone whose Thursday isn't full of meetings.

## 2. Code review is my main leadership tool

I can't be in every design discussion, but most changes pass through review. That makes review the cheapest place to teach.

A comment that says "rename this" fixes one line. A comment that says "this name hides that the call can fail, and the caller needs to know" fixes the next ten changes, because the author now looks for it. I try to write the second kind, and to say which comments are blockers and which are taste.

Review also tells me things no status meeting does: which parts of the system people are afraid to touch, where the tests are thin, and who is ready for harder work.

## 3. Every system has an on-call owner who isn't me

If I'm the only one who understands a system, I've failed at the management half of the job. It feels like being valuable. In practice it means the system can't be fixed while I'm on a plane.

So when I build something, the hand-over is part of the build: a runbook, a walkthrough, and a first incident where the new owner drives and I only watch. The watching is the hard part. Taking the keyboard is faster today and costs more every month after.

## 4. Two protected mornings a week

Meetings go after lunch on those days. Nothing else about my calendar is as strict.

Without it, the coding doesn't stop in one visible decision. It erodes: one "quick sync" at 10:00 splits a morning into two pieces too short to hold a problem in my head. A month later I notice I've reviewed plenty and written nothing.

Two mornings is small enough that the team rarely needs to break it, and big enough to finish something real each week.

## 5. Decisions get written down

When we pick one approach over another, I write a short note: what we chose, what we rejected and why. Ten minutes, usually less than a page.

It pays back when someone asks "why is it built this way?" six months later. Without the note, the answer is an hour-long meeting of people trying to remember. With it, the answer is a link, and a new engineer can read their way into the system without waiting for me.

## The test

One question checks all five: if I took two weeks off, would anything stall?

If the answer is yes, that thing is the next to hand over. The code I write is only worth it while the answer stays no.
