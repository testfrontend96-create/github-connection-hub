# YouTube episode link audit

Checked all 134 current episode pages against the complete 181-video public channel catalog.

- 124 episodes have confirmed direct video links, saved with an offline fallback.
- 10 could not be confirmed; their YouTube buttons are omitted rather than opening a channel, playlist, or unverified video.
- Existing content records, audio playback, permissions, and Apple/Spotify links were not changed.

## Unconfirmed episodes

Six existing video links could not be verified: their titles differ or the video is absent from the channel catalog, and YouTube blocked video-detail checks. Four episodes have no confirmed catalog match.

- **Red light therapy explained: How modern light affects energy & recovery** — Existing saved video needs confirmation.
- **Why your brain shrinks at night (and how to fix it) | Dr. Patrick Porter** — Existing saved video needs confirmation.
- **The hidden energy crisis: NAD, aging & why “healthy” isn’t enough** — Existing saved video needs confirmation.
- **Stem cells in crisis: Why your repair system is failing** — Existing saved video needs confirmation.
- **Microbiome myths unmasked: Data, disease & your hidden health code** — Existing saved video needs confirmation.
- **What if you’re doing everything right but your body disagrees? Kim ressler & anna marie frank** — No confirmed matching video in the public catalog.
- **The molecule that decides how fast you age: Dr. Jin-xiong she & jenny jones** — No confirmed matching video in the public catalog.
- **The truth about biomarkers, testing & living longer: Dr. Jin-xiong she & jason pencek** — No confirmed matching video in the public catalog.
- **Episode #20: Quantum frequencies and human biology** — No confirmed matching video in the public catalog.
- **Episode #6: The science and spirit behind root brands’ coffee revolution** — No confirmed matching video in the public catalog.

## Places checked

- Episode Listen on buttons: all 134 pages checked through the running site.
- Homepage and directory cards: open internal episode pages; their audio controls share the persistent player.
- Persistent player, including restored tracks: now resolves YouTube destinations through the same verified-link helper.
- RSS import: resolves confirmed videos and rejects playlists/channels as episode videos.
- Automatic catalog function: follows every continuation; tested against the real 181-video catalog and preserves a saved fallback.
- Admin listening-link fields: preserved; later direct-video corrections are allowed without modifying existing records.
- Content loading: uses the same verified catalog across saved and live episodes; no database function selects YouTube destinations.

The remaining ten require exact links or access to verifiable YouTube video details; no similar-title guesses were applied.
