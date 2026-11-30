# Sahara demo video script (3:00)

## Before recording

- Chrome, full screen, 1280×720 or 1920×1080. Allow the microphone (check at `/mic-test`).
- Live site https://sahara-woad-eight.vercel.app, or `docker compose up --build` and http://localhost:3000.
- Log in as family (`+919800011002`, OTP `123456`) and tap **Reset demo**.
- Keep two tabs open: elder (`+919800011001`) and the family dashboard.

## 0:00–0:20 · Landing

Show `/`.

"Hi, I'm Aman, and I built Sahara on my own. After a hospital discharge, most elders in India recover at home while their children live in other cities. Health apps expect English and typing. Sahara is a Hindi voice coach for the daily check-in, and it tells the family when something sounds wrong."

## 0:20–1:20 · Elder session in Hindi

Open `/elder/session?start=1` and tap **बोलिए**.

"Sahara greets Papa by name, asks about pain and walks him through chair exercises, all by voice in Hindi."

Say into the mic, letting Sahara reply each time:

1. "Haan ji, chalo."
2. "Thoda dard hai."
3. "Theek hai."

"If the mic doesn't work, the tap buttons and keypad still do."

## 1:20–1:55 · Red flag

Tap **बोलिए** and say "Seene mein dard ho raha hai." The session stops.

"Sahara is a coach, not a doctor. A red-flag phrase ends the session straight away."

Switch to `/family/whatsapp`.

"The family gets an urgent WhatsApp message, and the son replies *Main abhi call kar raha hoon*." Tap the quick reply.

## 1:55–2:25 · Family dashboard

Open `/family`.

"The family sees the pain trend, the session calendar and the last check-in." Tap the **हिंदी | English** toggle once. "The whole app works in Hindi and English."

## 2:25–2:50 · How it runs

Open `/family/settings/integrations`.

"Phone calls, WhatsApp and summaries go through Twilio, Exotel, Meta and OpenAI connectors that run in demo mode without keys. Anyone can start it with `docker compose up`, and it's live on Vercel today."

## 2:50–3:00 · Close

Back to `/`.

"Sahara keeps the family in the loop every morning. Dhanyavaad."

## YouTube

- Title: Sahara: Hindi voice coach for elders, with family WhatsApp alerts
- Check the uploaded length is under 3:00. If you run long, cut the integrations part to one sentence.
