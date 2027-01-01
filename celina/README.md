[← Back to portfolio](../README.md)

# C.E.L.I.N.A

A personal AI assistant that I run on my own PC or in a private cloud space.
The source is private; this page describes what it does.

## What it does

- **Chat and voice.** A streaming chat console around a 3D core, with spoken
  replies and hands-free questions through Siri Shortcuts.
- **Two assistants.** Celina, and Miku, a second persona with a separate
  sign-in, its own chat threads, and restricted permissions.
- **Studio.** Code with a live preview, plus game, full-stack, computer
  science, and bio lab tools.
- **Documents.** Reads PDF, Word, Excel, PowerPoint, e-books, images, and code.
- **Browser.** Drives a real Chromium to click, type, and read pages.
- **Computer helper.** A small linked script for media keys, opening apps,
  screenshots, and files in one folder, with approval cards.
- **Music.** Spotify playback with a DJ mode and lyrics.
- **Memory and devices.** Remembers context and works across phone and desktop
  as an installable web app.

## Stack

| Area | Tools |
| --- | --- |
| Server | Python, Flask |
| Front end | HTML, CSS, vanilla JavaScript (no build step), PWA |
| AI and voice | Multiple model providers (including Gemini and Groq), ElevenLabs |
| Browser control | Playwright |
| Hosting | Local, or Hugging Face Spaces |

## Security design

- Passcode gate with rate limits for anything reached from the internet, with
  optional Face ID or fingerprint sign-in.
- The built-in browser cannot reach the local machine or home network.
- After reading web content, a reply cannot run code or change files by itself.
