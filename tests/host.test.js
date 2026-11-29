"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const host = require("../src/host");
const ui = require("../src/ui");
const melody = require("../src/melody");
const lyrics = require("../src/lyrics");

function fixture() {
    let counter = 0;
    let active;
    let selection = [];
    const groups = [];
    const refs = [];
    const quarter = 705600000;
    const timeAxis = {
        getBlickFromSeconds: seconds => seconds * 2 * quarter,
        getTempoMarkAt: () => ({ bpm: 120 }),
        getMeasureMarkAtBlick: () => ({ numerator: 4, denominator: 4 })
    };
    let undos = 0;
    function data() {
        const storage = new Map();
        return {
            getScriptData: key => storage.get(key), setScriptData: (key, value) => storage.set(key, value),
            removeScriptData: key => storage.delete(key)
        };
    }
    function makeGroup(main) {
        const id = "group-" + counter++;
        const notes = [];
        return {
            notes, getUUID: () => id, getNumNotes: () => notes.length, getNote: i => notes[i],
            setName() {},
            addNote(note) {
                if (main) throw Error("notes cannot be added to a track's main group");
                note.parent = this;
                notes.push(note);
                notes.sort((a, b) => a.getOnset() - b.getOnset());
                return notes.indexOf(note);
            }
        };
    }
    function makeRef(main) {
        let target;
        let start = 0;
        let length = 0;
        return {
            setTarget: group => { target = group; },
            getTarget: () => target, isMain: () => main, isInstrumental: () => false,
            setTimeOffset: value => { start = value; },
            setTimeRange: (begin, duration) => { start = begin; length = duration; },
            getTimeOffset: () => start, getPitchOffset: () => 0, getOnset: () => start, getEnd: () => start + length,
            getIndexInParent() { return refs.indexOf(this); }
        };
    }
    function makeNote() {
        let text = "la";
        let phonemes = "";
        let language = "";
        let onset = 0;
        let duration = quarter;
        let pitch = 60;
        return {
            ...data(), getLyrics: () => text, setLyrics: value => { text = value; },
            getPhonemes: () => phonemes, setPhonemes: value => { phonemes = value; },
            getLanguageOverride: () => language, setLanguageOverride: value => { language = value; },
            getAttributes: () => ({ dF0VbrMod: 0.4, expValueX: 0.5 }),
            getOnset: () => onset, getDuration: () => duration, getPitch: () => pitch,
            setTimeRange: (begin, length) => { onset = begin; duration = length; },
            setPitch: value => { pitch = value; },
            getParent() { return this.parent; },
            getIndexInParent() { return this.parent.notes.indexOf(this); }
        };
    }
    const main = makeRef(true);
    main.setTarget(makeGroup(true));
    refs.push(main);
    active = main;
    const track = {
        getIndexInParent: () => 0, getNumGroups: () => refs.length, getGroupReference: i => refs[i],
        addGroupReference: ref => refs.push(ref) - 1
    };
    const project = {
        ...data(), getNumTracks: () => 1, getTrack: () => track, getTimeAxis: () => timeAxis,
        newUndoRecord: () => { undos++; }, addNoteGroup: group => groups.push(group) - 1,
        removeNoteGroup: index => { groups.splice(index, 1); }
    };
    const editor = { getCurrentGroup: () => active, getCurrentTrack: () => track,
        getSelection: () => ({ getSelectedNotes: () => selection }) };
    const sv = {
        QUARTER: quarter, getProject: () => project, getMainEditor: () => editor,
        getPlayback: () => ({ getPlayhead: () => 0 }), getHostInfo: () => ({ hostVersionNumber: 0x020102 }),
        create(type) {
            if (type === "NoteGroup") return makeGroup(false);
            if (type === "NoteGroupReference") return makeRef(false);
            if (type === "Note") return makeNote();
            if (type === "WidgetValue") {
                let value;
                return {
                    getValue: () => value, setValue: next => { value = next; },
                    setValueChangeCallback(fn) { this.click = fn; }
                };
            }
            throw Error("Unknown type " + type);
        }
    };
    return {
        sv, track, project, refs, groups, undos: () => undos,
        select: notes => { selection = notes; }, open: ref => { active = ref; }
    };
}

function draft(sv) {
    const anchor = host.anchor(sv);
    const options = { style: "J-Pop", key: "C", scale: "major", low: "A3", high: "E5", chords: "C F G", seed: "42",
        bpm: anchor.bpm, barPulses: anchor.barPulses };
    const phrases = lyrics.parse("ฉันชอบเธอ だいすき\n[chorus]\nอีกครั้ง one more time", { forMelody: true });
    return { anchor, options, phrases, sections: melody.generate(phrases, options, 2) };
}

test("inserts 17 editable mixed-language notes on an empty track and refuses an overlapping clip", () => {
    const f = fixture();
    const plan = draft(f.sv);
    assert.equal(host.insert(f.sv, plan, false), 17);
    assert.equal(f.refs.length, 2);
    assert.equal(f.refs[0].getTarget().getNumNotes(), 0);
    const notes = f.groups[0].notes;
    assert.deepEqual(notes.slice(0, 4).map(note => note.getLyrics()), ["ฉัน", "ชอบ", "เธอ", "だ"]);
    assert.ok(notes[0].getPhonemes());
    assert.equal(notes[3].getLanguageOverride(), "japanese");
    assert.equal(notes[9].getLanguageOverride(), "english");
    assert.throws(() => host.insert(f.sv, plan, false), /overlaps/);
    assert.equal(f.undos(), 1);
});

test("regenerates an applied phrase in place and keeps all other notes and pronunciations", () => {
    const f = fixture();
    host.insert(f.sv, draft(f.sv), false);
    const notes = f.groups[0].notes;
    const later = notes[7];
    const original = [later.getPitch(), later.getOnset(), later.getDuration()];
    f.open(f.refs[1]);
    f.select([notes[0]]);
    const plan = host.planSelectedPhrases(f.sv, "43");
    assert.equal(plan.writes.length, 7);
    assert.equal(host.applySelectedPhrases(f.sv, plan), 7);
    assert.equal(notes[0].getLyrics(), "ฉัน");
    assert.deepEqual([later.getPitch(), later.getOnset(), later.getDuration()], original);
    assert.throws(() => host.applySelectedPhrases(f.sv, plan), /changed/);
});

test("sorts the selection, preserves native lyrics and restores Thai conversion", () => {
    const f = fixture();
    host.insert(f.sv, draft(f.sv), false);
    f.open(f.refs[1]);
    const notes = f.groups[0].notes;
    const original = notes[0].getPhonemes();
    const originalLanguage = notes[0].getLanguageOverride();
    const originalTime = [notes[0].getOnset(), notes[0].getDuration(), notes[0].getPitch()];
    f.select([notes[3], notes[0]]);
    const preview = host.selection(f.sv);
    assert.deepEqual(preview.states.map(note => note.text), ["ฉัน", "だ"]);
    const rows = lyrics.parse("ดี hello", {})[0].rows;
    assert.equal(host.convert(f.sv, rows, [0, 1], preview.fingerprint, false, false), 1);
    assert.equal(notes[0].getLyrics(), "ดี");
    assert.equal(notes[3].getLyrics(), "だ");
    assert.deepEqual([notes[0].getOnset(), notes[0].getDuration(), notes[0].getPitch()], originalTime);
    assert.deepEqual(notes[0].getAttributes(), { dF0VbrMod: 0.4, expValueX: 0.5 });
    assert.throws(() => host.convert(f.sv, rows, [0, 1], preview.fingerprint, false, false), /changed/);
    assert.equal(host.restore(f.sv), 1);
    assert.equal(notes[0].getLyrics(), "ฉัน");
    assert.equal(notes[0].getPhonemes(), original);
    assert.equal(notes[0].getLanguageOverride(), originalLanguage);
});

test("rolls back prior notes when a later setter throws", () => {
    const f = fixture();
    host.insert(f.sv, draft(f.sv), false);
    f.open(f.refs[1]);
    const notes = f.groups[0].notes;
    const original = notes[1].setPhonemes;
    notes[1].setPhonemes = value => {
        if (value === "n a") throw Error("setter failed");
        original(value);
    };
    f.select(notes.slice(0, 2));
    const preview = host.selection(f.sv);
    const rows = lyrics.parse("ดี น่า", {})[0].rows;
    assert.throws(() => host.convert(f.sv, rows, [0, 1], preview.fingerprint, false, false), /setter failed/);
    assert.deepEqual(host.selection(f.sv).states, preview.states);
});

test("panel uses asynchronous forms when synchronous dialogs are unavailable", () => {
    const f = fixture();
    let answer;
    f.sv.showCustomDialogAsync = (form, callback) => { answer = { form, callback }; };
    const section = ui.panel(f.sv);
    const settings = section.rows.flatMap(row => row.columns || []).find(widget => widget.text === "Settings");
    settings.value.click();
    assert.match(answer.form.title, /Settings/);
    answer.callback({ status: true, answers: Object.fromEntries(answer.form.widgets.map(field => [field.name, field.default])) });
    const output = section.rows.flatMap(row => row.columns || []).filter(widget => widget.type === "TextArea");
    assert.match(output[1].value.getValue(), /Settings saved/);
});
