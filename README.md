# VERSHNYK.COM

Responsive website foundation for VERSHNYK Handwerk & Montage.

## Start

```bash
npm install
npm run dev
```

## Tests

```bash
npm test
```

The tests in `tests/` use fake Supabase, calendar and email services, so they never touch real data.

Content is separated in `src/data/site.ts` so services, social links, rates and hero slides can evolve independently from layout. Desktop and mobile layouts are included from the start.
