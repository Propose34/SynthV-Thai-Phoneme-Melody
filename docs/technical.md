# SynthV Thai Phoneme & Melody

An offline script for Synthesizer V Studio 2 Pro 2.1.2 and later. It approximates Central Thai pronunciation using the editor’s existing singing languages and can generate an editable vocal melody from Thai, Japanese and English lyrics. The primary voice target is Kasane Teto AI 2 v201.

[ติดตั้งและใช้งานภาษาไทย](install-th.md) · [API compatibility](compatibility.md) · [Phoneme mappings](phoneme-mapping.md) · [Example lyrics](../examples/lyrics.txt) · [Listening test](listening-test.md)

## Install

1. In Synthesizer V Studio 2 Pro, choose **Scripts > Open Scripts Folder**.
2. Copy [SynthV-Thai-Phoneme.js](../SynthV-Thai-Phoneme.js) into that folder and choose **Scripts > Rescan**.
3. Open the **Scripts** side panel and expand **Thai Phoneme & Melody**. For the modal workflow, install [SynthV-Thai-Phoneme-Dialog.js](../SynthV-Thai-Phoneme-Dialog.js) and launch **Thai Phoneme & Melody (Dialog)** under **Scripts > Lyrics**.

## Generate a melody

1. Import your backing track through the editor. Set the project tempo to match the backing and put the playhead on the first vocal beat. Open an empty space on a **vocal** track and select Kasane Teto AI 2.
2. Paste lyrics or use **Load Example**. Start a new line for each phrase. Put `[chorus]` on a line to start a repeated chorus block and `[verse]` or `[end]` on a line to end it.
3. Open **Settings** to choose J-Pop, Glitch Pop, Brainrot Pop, Rap, Kawaii Pop or Experimental Pop. Set key, scale, lowest and highest pitch, chords and seed as desired. The defaults are J-Pop, C major, A3–E5, seed 42 and two chorus passes. A progression such as `C Am:2 F G7` holds Am for two bars. Chords loop from the generation start. Place the playhead on a bar line if the progression should follow the backing’s bar lines.
4. Click **Generate**. The preview shows phrase numbers, pitches, durations and phonemes. Use **Edit Pronunciation** to review or change a reading before committing.
5. Click **Apply**. The script creates a **Vocal Melody** group with editable Piano Roll notes. An overlapping group on the same track blocks insertion. Open the generated group to edit notes or play it against your backing.

**Regenerate** accepts a reproducible seed. Before Apply, regenerate all preview phrases or enter specific phrase numbers such as `2, 4`. After Apply, select one or more generated notes from the phrases you want to change, choose **Selected Piano Roll phrases**, then preview and **Apply**. It updates the pitch, onset and duration of the affected phrases and retains their lyrics and phoneme settings. Ctrl+Z undoes an application. For exact repetition of a variation, use the same lyrics, style, seed, start tempo, meter, chord chart and range. A preview with individually regenerated phrases also depends on the seeds used for those edits.

The generator builds monophonic rhythm templates and pitch motifs, selects notes from the requested scale, gives chord tones extra weight at accents and cadences, and reuses the chorus rhythm and contour over the current harmony. Rap is a rhythmic style preset for notes in singing mode. The start tempo and meter shape the draft, and the editor plays it through the project’s tempo map.

## Convert existing notes

1. Select notes in one Piano Roll group. Enter your lyrics and choose **Convert**. Input spaces and `|` can constrain Thai segmentation.
2. Review IPA, candidates and warnings. **Settings** offers an automatic or fixed language for Thai candidates, a Latin text language override, and optional lexical-tone hints for hand tuning. Thai words use note-level phoneme overrides. Japanese and English notes keep their existing content by default. Enable explicit writing in Settings to write the supplied non-Thai lyrics.
3. If counts differ, choose **Align Notes** and enter one lyric-row number per selected note in chronological order. Use `-` to leave a note untouched. In a four-note selection, `1 - 3 4` leaves note 2 as it was.
4. Use **Edit Pronunciation** to pick a candidate or type space-delimited phonemes. A Thai reading requires valid phonemes. Apply after reviewing the warnings.
5. **Restore** recovers the original lyrics, language and user-specified phonemes for selected notes converted with the script. The editor’s Undo is also available.

**Dictionary** stores project-specific entries. Copy its text into another project’s dictionary to reuse it. Entries have the form `เธอ | mandarin | th 7`, using the 2.1.2 spellings documented in the mapping reference even when running a newer editor.

## Troubleshooting and limits

| Symptom | What to check |
| --- | --- |
| The panel is missing | Use Studio **2 Pro** 2.1.2 or later, copy the panel build via **Open Scripts Folder**, and choose **Rescan**. The Dialog build appears in the Scripts menu. |
| Apply asks for alignment | Open **Align Notes**, map each selected note to a numbered lyric row or `-`, and apply again. |
| A row has no phonemes | Correct the Thai spelling or boundaries, choose a different inventory, or enter valid phonemes in **Edit Pronunciation**. |
| Apply reports an overlap | Move the playhead to a free region or open a different vocal track and generate again. |
| The selection changed | Run **Convert** again with the intended notes selected. |
| Regenerate reports a missing or duplicated note | The generated phrase was structurally edited. Use a fresh preview for that passage or continue editing it in the Piano Roll. |
| Host Phonemes is blank | Open the generated group in the Piano Roll and give the editor time to compute the pronunciation. |
| The timing clashes with the backing | Check the project tempo, playhead and chart. The script reads project tempo and accepts a manual chord chart. Automatic backing-track analysis is outside this MVP. |

The Thai dictionary is intentionally small. Check unfamiliar names, spelling with irregular vowel length, homographs, silent-letter scope, and ambiguous boundaries. Use kana for Japanese kanji readings. English syllable counts use a small lookup and fallback heuristic with the host’s `+` continuation convention. A warning can call for review without being able to diagnose every possible alternate reading. Cross-language vowel length, consonant release, and word endings depend on the voice and note timing. Tone hints are advisory and never alter melody during conversion. Chords guide melody generation and yield to the selected scale and vocal range.

## Development

The installable files are standalone ES5.1 bundles. Node.js is only needed to build and test them.

```sh
npm run build
npm test
```

`src/normalize.js`, `segment.js`, `thai.js`, `dictionary.js`, `mapping.js` and `lyrics.js` handle text and pronunciation. The independent `melody.js` receives phrase lengths and musical settings. `host.js` owns project edits and `ui.js` owns the workflows.

Automated tests cover linguistic output, melody generation and the host adapter with mock objects. In Studio 2.3.0 with Teto v201, the native panel inserted 17 mixed-language notes, displayed computed phonemes, regenerated the selected seven-note phrase, and applied and restored one manually aligned note. Studio 2.1.2 is the documented compatibility target and still needs a live run. Thai audio quality still needs a listening review.
