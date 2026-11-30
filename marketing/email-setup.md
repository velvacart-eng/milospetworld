# Email Marketing Setup

## Current state (already built)
- 4 free guides at /free/* with email capture forms → stored in Supabase `leads` table
- `/api/leads` endpoint + `lead-followup` cron exist
- Gap: emails are collected but **nothing sends them yet**

## Step 1 — Pick an email tool (you)
Recommended: **Brevo** (brevo.com) — free 300 emails/day forever, decent templates.
Alternative: **Buttondown** — free 100 subscribers, dead simple, great for newsletters.

## Step 2 — What I'll do once you connect it
1. Wire `/api/leads` to also subscribe emails to your email tool (via API or webhook)
2. Set up automated welcome sequence (3 emails:
   - Email 1 (instant): deliver the guide they asked for + "here's what to read next"
   - Email 2 (day 2): best product reviews this week
   - Email 3 (day 5): free guide #2 + soft product recommendation)
3. Weekly newsletter template — I'll draft the first 4 issues
4. UTM tracking on all email links so we know what converts

## Step 3 — Lead magnets to add (I'll write these)
Current 4 guides exist. High-converting additions for dog owners:
- "Flea & Tick Season Checklist" (promotes ALZOO products — best EPC)
- "The 10 Essentials Every Dog Owner Needs" 
- "Dog Bed Buying Guide — Sizes & Materials Explained"
- "Puppy First 30 Days — Week-by-Week Checklist"

## What you need to do
1. Create Brevo or Buttondown account
2. Verify your sending domain (milospetworld.com) — I'll give you the DNS records to add
3. Give me the API key (store it in .env.local, never commit it)
