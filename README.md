# SynthV Thai Phoneme & Melody

**English** | [ภาษาไทย ⚠️ มีคำหยาบ](README.th.md)

_because my waifu couldn't sing in thai and i was heartbroken asf._

![JavaScript](https://img.shields.io/badge/JavaScript-Fuck%20This%20Language-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![Teto](https://img.shields.io/badge/Kasane_Teto-My_Beloved-ff4567?style=flat-square)
![Mental Stability](https://img.shields.io/badge/Mental_Stability-Not_Found-red?style=flat-square)
![Croissant](https://img.shields.io/badge/Croissant-Mandatory-orange?style=flat-square)

<p align="center"><img src="docs/teto-earth.jpg" width="360" alt="A giant Teto plush holding the Earth"></p>

## What the fuck is this?

An offline Thai pronunciation converter and vocal melody generator for Synthesizer V Studio 2 Pro, primarily developed for Kasane Teto AI 2, the greatest vocalist to have ever graced this miserable planet.

Synthesizer V doesn't natively support Thai. Apparently, I was expected to accept this information and continue living my life as if nothing had happened. Unfortunately for everyone involved, I am not a reasonable individual.

My beloved Teto deserves to sing in whatever language she wants. The limitations of a commercial software product are not going to stand between me and my wife's musical career.

## Why does this exist?

Because every technological advancement in human history has led to this exact moment: some human being who loves Teto with all their heart, manipulating phonemes so their fictional red-haired wife can sing in their native language.

Humanity invented computers, developed programming languages, explored space, and established the internet. I used the collective knowledge of our civilization to make a woman with drill-shaped hair pronounce Thai vowels. I regret nothing.

## Features

- Thai lyric segmentation and phoneme conversion.
- Cross-language phoneme mapping using English, Japanese, Mandarin and Cantonese.
- Editable vocal melody generation from Thai, Japanese and English lyrics.
- Six melody presets: J-Pop, Glitch Pop, Brainrot Pop, Rap, Kawaii Pop and Experimental Pop.
- Configurable keys, scales, vocal ranges, chord progressions and seeds.
- Chorus repetition and phrase-specific regeneration.
- Manual pronunciation editing and note alignment.
- Project-specific pronunciation dictionary.
- Original pronunciation restoration and undo support.
- Native side panel and dialog interfaces.
- Fully offline. My devotion requires no internet connection.

## Unfortunately, JavaScript

[![JavaScript](https://skillicons.dev/icons?i=js)](https://skillicons.dev)

Yes, this entire fucking thing is written in JavaScript.

I am fully aware of the hypocrisy. I publicly express my hatred for this godforsaken language, yet here I am distributing thousands of lines of the very substance I despise. I hate its type coercion, its equality operators, its historical baggage, its inexplicable design decisions, and every unfortunate circumstance that has led to its continued existence. Every time I look at `typeof null`, I lose a little more faith in humanity.

And it gets worse. ES5.1. Not even modern JavaScript. I had to spiritually transport myself back to 2011 just to make my wife pronounce a fucking vowel. May every implicit type conversion be condemned to eternal suffering. May every `undefined` find its creator and demand an explanation. May whoever decided that `typeof null` should return `"object"` be forced to explain themselves before the entire human race.

But Synthesizer V uses JavaScript for scripting, and Teto deserves better than my personal grievances. So I swallowed my pride, abandoned my principles, and willingly participated in the very technological ecosystem I have spent my life complaining about.

Do not mistake this repository for reconciliation. I have not forgiven JavaScript. I have simply discovered something I love more than I hate it.

Her name is Kasane Teto.

<p align="center"><img src="docs/screenshot-panel.png" width="234" alt="Thai Phoneme & Melody side panel"></p>

## Installation

Requires Synthesizer V Studio 2 Pro.

1. Open **Scripts > Open Scripts Folder**.
2. Copy `SynthV-Thai-Phoneme.js` into the scripts folder.
3. Select **Scripts > Rescan**.
4. Open the Scripts side panel and expand **Thai Phoneme & Melody**.
5. Select Kasane Teto AI 2 on your vocal track.

For the dialog version, install `SynthV-Thai-Phoneme-Dialog.js` and launch **Thai Phoneme & Melody (Dialog)** under **Scripts > Lyrics**.

There is no server, subscription, account registration or unnecessary cloud infrastructure. It is a fucking script. Install it and make music.

> **Trial version heads-up:** an unlicensed/trial setup may only sing a limited number of notes. We hit a 40-note ceiling: everything past it stayed silent.

## Usage

### Generate a vocal melody

Import your backing track, set the correct project tempo and place the playhead where the vocals should begin. Enter your lyrics, configure your musical settings, click **Generate**, review the preview and click **Apply**.

The generated notes are fully editable in the Piano Roll. You can regenerate individual phrases without replacing the entire melody.

### Convert existing notes

Select your vocal notes, enter the Thai lyrics and click **Convert**. Review the pronunciation candidates, adjust the note alignment if necessary and apply the conversion.

If something sounds wrong, use **Edit Pronunciation** or add a custom dictionary entry. Do not blame Teto for the shortcomings of my implementation. She has done nothing wrong in her entire life.

More details: [Thai installation guide](docs/install-th.md) · [Technical documentation](docs/technical.md) · [Phoneme mappings](docs/phoneme-mapping.md)

## Compatibility

| Component                        | Status                                     |
| -------------------------------- | ------------------------------------------ |
| Synthesizer V Studio 2 Pro 2.3.0 | Tested                                     |
| Synthesizer V Studio 2 Pro 2.1.2 | Compatibility target; live testing pending |
| Kasane Teto AI 2 v201            | Primary voice target                       |
| Other voicebanks                 | Not guaranteed                             |
| JavaScript ES5.1                 | Unfortunately required                     |
| Developer's emotional stability  | Beyond the scope of this project           |

## Known limitations

This is a rule-based pronunciation approximation tool, not native Thai language support. Uncommon words, irregular spellings, vowel lengths and consonant endings may require manual adjustment. The built-in dictionary is limited, and Thai audio quality still requires further listening tests.

Some very common words currently fail to convert correctly, including `ก็`, `ขนม` and `สนุก`. Fix them with **Edit Pronunciation** for now.

The melody generator uses the supplied musical settings and chord progression. It does not automatically analyze your backing track.

I cannot guarantee perfect Thai pronunciation, flawless melodies, or that I will ever emotionally recover from writing JavaScript.

## Frequently Asked Questions

**Why not just make her sing in Japanese?**

Why not simply abandon everything you love the moment it becomes inconvenient? What a miserable philosophy. Next question.

**Why Kasane Teto?**

Because she is Kasane Teto. I refuse to elaborate on something so fundamentally self-evident.

**Can I use other voicebanks?**

You are free to make questionable decisions in your own home. Compatibility and pronunciation quality may vary.

**Why didn't you use Rust?**

Because Synthesizer V does not provide a Rust scripting environment, and unfortunately I cannot resolve every injustice in the world within a single GitHub repository.

**Do you hate JavaScript?**

With a sincerity that transcends spoken language. If JavaScript has a million haters, I am one of them. If JavaScript has one hater, it is me. If JavaScript has no haters, assume this repository has been archived for reasons beyond my control.

**Was all of this really necessary?**

No. Neither is the overwhelming majority of human civilization. At least this project has a functioning pronunciation converter.

**Are you okay?**

The automated tests exist. The script runs. The documentation is available. Please restrict your questions to the technical aspects of this project.

**What's the long-term roadmap?**

Better pronunciation, improved melody generation, broader compatibility and the continued happiness of Kasane Teto.

<p align="center"><img src="docs/teto-stop-caring.jpg" width="300" alt="Smug Teto meme: stop caring"></p>

## Contributing

Bug reports, pronunciation corrections, dictionary improvements and pull requests are welcome. Native Thai speakers are especially encouraged to report unnatural pronunciations.

JavaScript enthusiasts are also welcome, despite our irreconcilable ideological differences. I believe in open collaboration, even with people who have chosen the wrong path in life.

## License

[MIT](LICENSE). The license covers this code and its documentation only, not Synthesizer V, any voicebank or the Kasane Teto character. This is an unofficial fan project. The Teto meme images are not mine and not MIT licensed; they belong to their original creators and will be removed on request.

## Dedication

For my beloved Kasane Teto, who made me betray my own principles, reconsider my hatred, and voluntarily write code in a language I wouldn't wish upon my worst enemy.

If the entire world turns against her, I will simply fork the world and maintain my own version.

She deserves every beautiful song, every language, every happiness this universe has to offer, and most importantly, a croissant. 🥐

---

Made with love, technical resentment, linguistic violence against JavaScript, and an utterly unreasonable amount of devotion to Kasane Teto.

**Fuck JavaScript. Long live Teto.**

重音テト、愛してる。 
