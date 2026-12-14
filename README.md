## Assignment 1: Event Ticketing

**Student:** Tazhibayeva  Amina  
**Student group:** SE-2522
**Variant:** 5.Event Ticketing  

## About the project

This is a small ticket price calculator made with Node.js. I used the built-in `http` module, so there is no Express and no extra runtime dependencies

The user enters the ticket price, number of tickets, buyer type and how many days are left before the event. Then the server checks the input, calculates the final price, saves the calculation to a JSON file and shows the result

## How the calculation works

There are a few discounts:

- Regular buyer - no discount
- Student -  20% discount
- Senior — 30% discount
- Early bird - 15% discount if the ticket is bought 30 or more days before the event
- Group - extra 10% discount when buying 10 or more tickets

The discounts are applied one after another. After that, the service fee of 5% is added to the discounted subtotal

The result also has a category:

- `none` no discount
- `small` discount is less than 30%
- `big` discount is 30% or more

## How to run

You need Node.js installed

```bash
npm install
npm test
npm start
```

After starting the server, open:

```text
http://localhost:3000
```

For development, you can also use:

```bash
npm run dev
```

It restarts the server when a file changes

## Environment variable

| Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `3000` | Port used by the server |

## Endpoints

| Method | Path | What it does | Success | Errors |
| --- | --- | --- | --- | --- |
| GET | `/` | Opens the calculator form | 200 HTML | — |
| GET | `/style.css` | Returns the CSS file | 200 CSS | — |
| POST | `/calculate` | Calculates the ticket price using form data | 200 HTML | 400 if the input is invalid, 413 if the body is bigger than 10 KB |
| GET | `/api/calculate` | Calculates the price using query parameters | 200 JSON | 400 JSON if the input is invalid |
| GET | `/api/history?limit=10` | Returns calculation history, newest first | 200 JSON | 400 if the limit is invalid |
| DELETE | `/api/history` | Clears the calculation history | 204 | — |
| GET | `/about` | Shows student and variant information | 200 HTML | — |

Unknown paths return `404`. If the method is not allowed for a known path, the server returns `405` with an `Allow` header
Server errors return `500`

### API example

```text
GET /api/calculate?basePrice=10000&quantity=2&buyerType=student&daysBefore=10
```

Example response:

```json
{
  "input": {
    "basePrice": 10000,
    "quantity": 2,
    "buyerType": "student",
    "daysBefore": 10
  },
  "result": {
    "discounts": [
      { "name": "Student", "percent": 20 }
    ],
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

```text
server.js                 creates the server and handles routes
lib/calculator.js         calculates the ticket price
lib/validate.js           checks the input
lib/storage.js            saves and reads calculation history
lib/http-utils.js         HTTP and request helper functions
public/index.html         calculator form
public/style.css          page styles
tests/calculator.test.js  calculator tests
data/history.json         saved calculations
```

## Validation and history

The server checks all fields again, even though the form also has HTML validation. This is important because requests can also be sent through Postman or curl

The calculation history is stored in `data/history.json`. I used `fs/promises` with `async/await`. If the file does not exist, the history starts as an empty array. A promise queue is used for file operations so that simultaneous writes do not overwrite each other

## Tests

I used the built-in `node:test` and `node:assert` modules.

The tests cover regular, student and senior buyers, early bird and group discounts, discount combinations, free tickets and the result categories.

Run the tests with:

```bash
npm test
```

## Screenshots

Add screenshots here:
<img width="1920" height="1080" alt="Снимок экрана 2026-12-14 162408" src="https://github.com/user-attachments/assets/86c99e90-9f19-48f9-b47f-819d9a2160cb" />
<img width="1920" height="1080" alt="Снимок экрана 2026-12-14 162418" src="https://github.com/user-attachments/assets/3b962df6-15f7-42dc-b1ab-e687a2d85aad" />
<img width="1920" height="1080" alt="Снимок экрана 2026-12-14 163007" src="https://github.com/user-attachments/assets/46ed830b-b851-4a32-a221-f4c490fd6874" />


## My implementation notes

I kept the calculator function separate from the server. It only receives the input and returns the result, so it is easier to test

I also kept validation and file storage in separate files instead of putting everything in `server.js`. The server still checks the input before calculating anything, and every successful calculation is saved to the history file

