# Chinese learning website

Version 0.1: dictionary search, flashcards and a multiple-choice quiz. No login needed.
Search uses Supabase. Accounts come next.

## Run it on your computer

1. Install Node.js (LTS).
2. In this folder: `npm install`
3. `npm run dev` and open the address it prints.

## Load the full dictionary (once)

In PowerShell, in this folder:

```powershell
$env:SUPABASE_SECRET_KEY = "paste your secret key here"
npm run import-dictionary
```

The key is under Supabase dashboard > Project Settings > API Keys. Never share or commit it.

## Rank common words first

Run `supabase/migrations/002_fast_search_by_frequency.sql` once (Supabase SQL Editor), then `npm run import-frequency`.
