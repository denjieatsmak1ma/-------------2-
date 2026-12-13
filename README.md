# WT2 · Assignment 1 — Event Ticketing (Variant 5)

**Student:** Your Full Name · **Student ID:** YOUR_STUDENT_ID
**Variant:** 5 — Event Ticketing · **Course:** Web Technologies 2 (Back End), WT (B) 1208

A small web service written with **Node.js only** (built-in `http` module, no Express, no dependencies).
The user enters a ticket price, a number of tickets, a buyer type and the days before the event. The server validates the data, calculates the price, saves the result to `data/history.json` and shows an HTML page or JSON.

## Calculator (variant 5)

- Buyer type: regular (no discount), student −20%, senior −30%.
- Early bird: −15% if 30 or more days before the event.
- Group of 10 or more tickets: extra −10%.
- Discounts are applied one after another. The service fee is 5% of the discounted subtotal.
- Result: price per ticket, discounts applied, subtotal, service fee, total.
- Category: `none` (0%), `small` (less than 30%), `big` (30% or more).

## How to install and run

```bash
npm install
npm test        # runs the calculator tests (node:test)
npm start       # http://localhost:3000
npm run dev     # restarts the server when a file changes
```

## Environment variables

| Variable | Default | Meaning |
| --- | --- | --- |
| `PORT` | `3000` | port of the server |

## Endpoints

| Method | Path | Description | Success | Errors |
| --- | --- | --- | --- | --- |
| GET | `/` | form page | 200 HTML | — |
| GET | `/style.css` | styles | 200 text/css | — |
| POST | `/calculate` | form data (`application/x-www-form-urlencoded`) | 200 HTML result page | 400 HTML page with errors; 413 if body > 10 KB |
| GET | `/api/calculate` | `?basePrice=&quantity=&buyerType=&daysBefore=` | 200 JSON | 400 JSON `ValidationError` |
| GET | `/api/history` | `?limit=` (1–100, default 20), newest first | 200 JSON array | 400 invalid limit |
| DELETE | `/api/history` | clears the history | 204 | — |
| GET | `/about` | name, student ID, variant, domain | 200 HTML | — |
| any | unknown path | — | — | 404 (JSON for `/api/...`) |
| wrong method | known path | — | — | 405 with `Allow` header |

A corrupted `data/history.json` gives 500 with a general message (the details are only in the server log).

Example: `GET /api/calculate?basePrice=10000&quantity=2&buyerType=student&daysBefore=10`

```json
{
  "input": { "basePrice": 10000, "quantity": 2, "buyerType": "student", "daysBefore": 10 },
  "result": {
    "discounts": [{ "name": "Student", "percent": 20 }],
    "totalDiscountPercent": 20,
    "category": "small",
    "pricePerTicket": 8000,
    "subtotal": 16000,
    "serviceFee": 800,
    "total": 16800
  },
  "calculatedAt": "2026-09-12T10:15:00.000Z"
}
```

## Project structure

```
server.js            creates the server, routes the requests, logs them
lib/calculator.js    pure function: input object -> result object
lib/validate.js      validation, returns { ok, values, errors }
lib/storage.js       reads and writes data/history.json (fs/promises, promise queue)
lib/http-utils.js    sendHtml, sendJson, readBody, parseQuery
public/index.html    form page
public/style.css     styles
tests/calculator.test.js
data/history.json    history (the first record is a seed record with my name and ID)
```

## Screenshots

Add here: the form, the result page, the 400 page, Postman for `/api/calculate`.

## Decisions

I kept `calculator.js` a pure function, so it is easy to test and I can reuse it in Express in A2. The discounts are applied one after another, and the 5% fee is added to the already discounted price. The limits of the fields (min and max) are the same in `index.html` and in `validate.js`, but the server checks everything again because a request can be sent with curl or Postman. Writes to the history file go through a promise queue, so two requests at the same time do not lose data.
