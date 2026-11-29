# Phoneme mapping reference

The converter first derives a Thai onset, vowel and length, coda, and lexical tone. Then it ranks candidates from individual note-level Synthesizer V inventories. The value in the Preview is a candidate for synthesis. IPA describes the Thai target. Use **Edit Pronunciation** to see alternatives and their tradeoffs.

| Inventory | Role and tradeoffs |
| --- | --- |
| Cantonese | The default candidate for many checked syllables. Compare the dedicated stop codas and nasal endings. Useful open-mid vowels, with compromises for Thai /r/, /ɯ/ and certain clusters. |
| Japanese | Often selected for open syllables, /ɯ/ and clean sustained vowels. Its nasal coda and limited consonant endings make it a lower-priority choice for many closed syllables. |
| Mandarin | Offers useful aspirated stops, palatal affricates and /ɤ/. Candidates that need a final sound excluded by this mapping, such as an oral stop, are omitted. |
| English | Useful for some consonant clusters, glottal closures and diphthongs. Check the release of final stops and the vowel color on sustained notes. |
| Korean | Its vowel and final stop patterns merit comparison in listening tests. The documented note override lists four languages, so this script does not write Korean overrides on the 2.1.2 path. |
| Spanish | A tap and five clear vowels could be useful. Fewer Thai vowel contrasts and no dedicated Thai-style unreleased stop codas. It shares the same note-override constraint as Korean in this implementation. |

[Note language override](https://resource.dreamtonics.com/scripting/Note.html#setLanguageOverride) · [Pronunciation manual](https://sv2.docs.dreamtonics.com/en/phonemes) · [Official symbol tables](https://resource.dreamtonics.com/sv230b1_phoneme_changes.html)

| Thai reading | Thai target | Candidate language | 2.1.2 symbols | 2.3.0 symbols |
| --- | --- | --- | --- | --- |
| ขอบ | /kʰɔːp̚˨˩/ | Cantonese | `kh O :p_}` | `k oo -p` |
| ฉัน | /tɕʰan˩˩˦/ | Cantonese | `tsh 6 :n` | `c a -n` |
| เธอ | /tʰɤː˧/ | Mandarin | `th 7` | `t e` |
| เลย | /lɤːj˧/ | Mandarin | `l 7 :\i` | `l e -i` |
| ดี | /diː˧/ | Japanese | `d i` | `d i` |
| กรุง | /kruŋ˧/ | English | `k r uw ng` | `k r uw ng` |

The tables are case-sensitive. Manual candidates are validated against the documented symbols implemented for each language and version. Validation checks symbol membership. Synthesizer V determines phone realization and timing in context. Cantonese /aː/ versus /ɐ/ can sometimes signal the Thai vowel contrast. In other candidates the short and long vowel may use the same symbol. In those cases the written IPA and the note or phoneme timing provide the length cue.
