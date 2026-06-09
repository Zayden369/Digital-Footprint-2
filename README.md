# Carbon Compass

Carbon Compass is a smart web assistant that helps individuals understand, track, and reduce their carbon footprint through simple actions and personalized insights.

The app estimates yearly CO2e emissions across home energy, heating, driving, flights, food, and shopping habits. It then recommends practical reduction actions based on the user's profile and lets users track selected actions over time.

## Features

- Dynamic carbon footprint calculator
- Personalized assistant insights
- Context-aware action recommendations
- Emissions chart by category
- Action tracking with local progress
- Responsive design for desktop and mobile
- Automated tests for the carbon model and recommendation logic
- Static frontend, easy to deploy

## Tech Stack

- HTML
- CSS
- JavaScript
- Canvas API
- Browser local storage
- Node.js test runner
- Optional Node.js local server

## Project Structure

```text
Digital Footprint/
|-- index.html
|-- styles.css
|-- app.js
|-- carbon-model.js
|-- server.js
|-- package.json
|-- README.md
`-- tests/
    `-- carbon-model.test.js
```

## How It Works

1. The user enters lifestyle details such as electricity usage, car distance, flights, diet, and shopping habits.
2. `carbon-model.js` calculates an estimated yearly carbon footprint.
3. The assistant identifies the biggest emission sources.
4. Recommended actions are ranked by estimated impact and user context.
5. The user can select actions and track estimated progress.

## Run Locally

Make sure Node.js is installed, then run:

```bash
npm start
```

Open this URL in your browser:

```text
http://127.0.0.1:4173/
```

You can also run the server directly:

```bash
node server.js
```

## Run Tests

Run the automated test suite:

```bash
npm test
```

Run syntax checks:

```bash
npm run check
```

## Deployment

For static hosting platforms, upload these files:

```text
index.html
styles.css
app.js
carbon-model.js
```

You can deploy it on:

- GitHub Pages
- Netlify
- Vercel
- Cloudflare Pages
- Any static web hosting service

`server.js`, `package.json`, and `tests/` are useful for local development and evaluator checks. They are optional for basic static hosting.

## Purpose

This project demonstrates:

- Ability to build a smart, dynamic assistant
- Logical decision making based on user context
- Practical and real-world usability
- Clean and maintainable code
- Automated testing for core application logic

## Tags

`Sustainability` `Carbon Footprint` `Climate Tech` `JavaScript` `Frontend` `Web App`
