"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const lyrics = require("../src/lyrics");
const thai = require("../src/thai");
const mapping = require("../src/mapping");
const dictionary = require("../src/dictionary");

const examples = [
    ["สวัสดี", "ส วัส ดี"],
    ["วันนี้อากาศดี", "วัน นี้ อา กาศ ดี"],
    ["เธอน่ารักจังเลย", "เธอ น่า รัก จัง เลย"],
    ["คิดถึงนะ", "คิด ถึง นะ"],
    ["ไม่เป็นไร", "ไม่ เป็น ไร"],
    ["อย่าเพิ่งไป", "อย่า เพิ่ง ไป"],
    ["ห้ามกด", "ห้าม กด"],
    ["ขอบคุณครับ", "ขอบ คุณ ครับ"],
    ["กรุงเทพมหานคร", "กรุง เทพ ม หา น คร"],
    ["ฉันชอบเธอ だいすき", "ฉัน ชอบ เธอ だ い す き"],
    ["นอนก่อนนะ おやすみ", "นอน ก่อน นะ お や す み"],
    ["อีกครั้ง one more time", "อีก ครั้ง one more time"]
];

for (const [source, expected] of examples) {
    test("segments " + source, () => {
        const rows = lyrics.parse(source, { forMelody: true })[0].rows;
        assert.deepEqual(rows.map(row => row.text), expected.split(" "));
        for (const row of rows.filter(row => row.thai)) {
            assert.ok(row.ipa);
            assert.ok(row.phonemes);
            assert.ok(!row.warning);
        }
    });
}

test("handles vowel length, clusters, onset class, codas and irregular readings", () => {
    assert.equal(thai.read("กัด")[0].long, false);
    assert.equal(thai.read("กาด")[0].long, true);
    assert.deepEqual(thai.read("กลัว")[0].onset, ["k", "l"]);
    assert.equal(thai.read("กลัว")[0].vowel, "ua");
    assert.equal(thai.read("นอน")[0].coda, "n");
    assert.equal(thai.read("ขอบ")[0].coda, "p");
    assert.equal(thai.read("ศุกร์")[0].coda, "k");
    assert.match(thai.read("ศุกร์")[0].warning, /silent/);
    assert.equal(dictionary.read("เพิ่ง")[0].long, false);
    assert.equal(dictionary.read("อย่า")[0].tone, "low");
});

test("detects all five tones and dead syllables", () => {
    const tones = ["กา", "ก่า", "ก้า", "ก๊า", "ก๋า", "ขา", "ขาด", "คัด", "คาด", "หนา"]
        .map(word => thai.read(word)[0].tone);
    assert.deepEqual(tones, ["mid", "low", "falling", "high", "rising", "rising", "low", "high", "falling", "rising"]);
});

test("normalizes decomposed sara am and handles explicit boundaries and repetition", () => {
    const a = lyrics.parse("น้ำ|ดีๆ", {})[0].rows;
    const b = lyrics.parse("น\u0e4d\u0e49\u0e32 ดี ๆ", {})[0].rows;
    assert.deepEqual(a, b);
    assert.equal(a[0].text, "น้ำ");
    assert.equal(a[2].text, "ๆ");
    assert.ok(a[2].warning);
});

test("flags ambiguous and unknown material and accepts a user dictionary", () => {
    const ambiguous = lyrics.parse("ตากลม", {})[0].rows;
    assert.ok(ambiguous.some(row => row.warning));
    const unknown = lyrics.parse("ฤๅ", {})[0].rows;
    assert.ok(unknown.some(row => row.warning && !row.phonemes));
    const custom = lyrics.parse("ฟ้า", { custom: { "ฟ้า": {language: "english", phonemes: "f aa"} } })[0].rows[0];
    assert.equal(custom.language, "english");
    assert.equal(custom.phonemes, "f aa");
    assert.equal(custom.tone, "high");
});

test("groups kana digraphs and aligns multi-syllable English using host continuation", () => {
    const rows = lyrics.parse("きょう hello", { forMelody: true })[0].rows;
    assert.deepEqual(rows.map(row => [row.text, row.language]), [
        ["きょ", "japanese"], ["う", "japanese"], ["hello", "english"], ["+", "english"]
    ]);
    assert.equal(lyrics.parse("konnichiwa", { latinLanguage: "japanese" })[0].rows[0].language, "japanese");
    assert.ok(lyrics.parse("東京", {})[0].rows[0].warning);
});

test("validates all emitted candidates against versioned inventories", () => {
    for (const modern of [false, true]) {
        for (const word of Object.keys(dictionary.words)) {
            for (const sound of dictionary.read(word)) {
                const candidates = mapping.candidates(sound, modern);
                assert.ok(candidates.length);
                for (const candidate of candidates) {
                    assert.equal(mapping.validate(candidate.language, candidate.phonemes, modern), candidate.phonemes);
                    const legacy = mapping.toLegacy(candidate.language, candidate.phonemes, modern);
                    assert.equal(mapping.validate(candidate.language, legacy, false), legacy);
                }
            }
        }
    }
    assert.equal(mapping.validate("cantonese", "kh O :p_}", false), "kh O :p_}");
    assert.equal(mapping.validate("cantonese", "k oo -p", true), "k oo -p");
    assert.throws(() => mapping.validate("cantonese", "kh O -p", false), /Invalid/);
    assert.throws(() => mapping.validate("japanese", "n aa", true), /Invalid/);
});
