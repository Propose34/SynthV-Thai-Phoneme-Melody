"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const melody = require("../src/melody");

const base = { style: "J-Pop", key: "C", scale: "major", low: "A3", high: "E5",
    chords: "C Am:2 F G7", seed: "42", bpm: 130, barPulses: 16 };
const phrases = [8, 5, 7].map((count, i) => ({ rows: Array(count).fill({}), chorus: i > 0 }));

test("produces deterministic variations in all six styles", () => {
    const arrangements = new Set();
    for (const style of melody.styles) {
        const options = { ...base, style };
        const sections = melody.generate(phrases, options, 2);
        assert.deepEqual(sections, melody.generate(phrases, options, 2));
        assert.notDeepEqual(sections, melody.generate(phrases, { ...options, seed: "43" }, 2));
        arrangements.add(JSON.stringify(sections.map(section => section.notes)));
        assert.deepEqual(sections.map(section => section.notes.length), [8, 5, 7, 5, 7]);
        let end = 0;
        for (const section of sections) {
            for (const note of section.notes) {
                assert.ok(note.pulse >= end);
                assert.ok(note.pitch >= 57 && note.pitch <= 76);
                assert.ok([0, 2, 4, 5, 7, 9, 11].includes(note.pitch % 12));
                end = note.pulse + note.length;
            }
            assert.ok(end <= section.start + section.span);
        }
    }
    assert.equal(arrangements.size, 6);
});

test("repeats chorus rhythm, uses chords and recognizes project tempo and meter", () => {
    const sections = melody.generate(phrases, base, 2);
    const relative = section => section.notes.map(note => [note.pulse - section.start, note.length]);
    assert.deepEqual(relative(sections[1]), relative(sections[3]));
    assert.deepEqual(relative(sections[2]), relative(sections[4]));
    const original = melody.generate(phrases, { ...base, chords: "C" }, 1);
    const reharmonized = melody.generate(phrases, { ...base, chords: "Dm" }, 1);
    assert.notDeepEqual(original[0].notes.map(note => note.pitch), reharmonized[0].notes.map(note => note.pitch));
    assert.notDeepEqual(original, melody.generate(phrases, { ...base, chords: "C", bpm: 70, barPulses: 12 }, 1));
});

test("regenerates a selected preview phrase within its slot", () => {
    const before = melody.generate(phrases, base, 2);
    const after = melody.generate(phrases, { ...base, seed: "999" }, 2, before, { 2: true });
    assert.notDeepEqual(after[1].notes, before[1].notes);
    after.forEach((phrase, index) => {
        assert.equal(phrase.span, before[index].span);
        assert.equal(phrase.start, before[index].start);
        if (index !== 1) assert.deepEqual(phrase, before[index]);
    });
});

test("rejects invalid seeds, ranges, chords and repeat counts", () => {
    assert.throws(() => melody.generate(phrases, { ...base, seed: "4294967296" }, 1), /seed/);
    assert.throws(() => melody.generate(phrases, { ...base, low: "F#4", high: "F#4" }, 1), /no notes/);
    assert.throws(() => melody.generate(phrases, { ...base, chords: "Hmaj9" }, 1), /Invalid chord/);
    assert.throws(() => melody.generate(phrases, base, 0), /repeat/);
});
