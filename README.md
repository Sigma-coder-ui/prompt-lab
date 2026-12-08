# Prompt Lab

A MERN app to test and compare AI prompts side by side, and save the best ones in a library.

## Features
- Compare Prompt A and Prompt B on the same model
- Techniques: zero-shot, few-shot, chain-of-thought
- Optional system prompt and temperature control
- See the exact final prompt sent to the AI
- Save, load, and delete prompts (MongoDB)

## Tech
React (Vite), Node.js, Express, MongoDB (Mongoose), Gemini or Anthropic API

## Run it

1. Start MongoDB on your computer (or use a MongoDB Atlas link in `MONGO_URI`).

2. Server:
```
cd server
npm install
cp .env.example .env     # then open .env and add your API_KEY
npm run dev
```

3. Client (new terminal):
```
cd client
npm install
npm run dev
```

4. Open http://localhost:5173

## Get a free API key
Google AI Studio gives a free Gemini key. Keep `PROVIDER=gemini` in `.env`.
To use Anthropic instead, set `PROVIDER=anthropic`, add that key, and set a valid `MODEL`.

## How it works
- `POST /api/ai/compare` builds the final prompt using the chosen technique, calls the model for A and B at the same time, and returns both answers.
- `/api/prompts` is the CRUD for the saved library.
