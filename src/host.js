"use strict";

var mapping = require("./mapping");
var melody = require("./melody");
var DICTIONARY = "synthvThai.dictionary.v1";
var BACKUP = "synthvThai.original.v1";
var GENERATED = "synthvThai.generated.v1";
var serial = 0;

function requireMethod(object, name) {
    if (!object || typeof object[name] !== "function") { throw new Error("Host API unavailable: " + name); }
}

function context(sv) {
    var editor = sv.getMainEditor();
    var reference = editor.getCurrentGroup();
    if (!reference || reference.isInstrumental()) { throw new Error("Open a vocal track in the Piano Roll / เปิดแทร็กร้อง"); }
    var group = reference.getTarget();
    var track = editor.getCurrentTrack();
    return {
        project: sv.getProject(), editor: editor, reference: reference, group: group, track: track,
        key: [group.getUUID(), reference.getTimeOffset(), reference.getPitchOffset(),
            track.getIndexInParent(), reference.getIndexInParent()].join("/")
    };
}

function state(note) {
    return {
        text: note.getLyrics(), phonemes: note.getPhonemes(), language: note.getLanguageOverride(),
        onset: note.getOnset(), duration: note.getDuration(), pitch: note.getPitch()
    };
}

function samePronunciation(a, b) {
    return a.text === b.text && a.phonemes === b.phonemes && a.language === b.language;
}

function pronunciation(note, value) {
    if (note.getLyrics() !== value.text) { note.setLyrics(value.text); }
    if (note.getLanguageOverride() !== value.language) { note.setLanguageOverride(value.language); }
    if (note.getPhonemes() !== value.phonemes) { note.setPhonemes(value.phonemes); }
    if (!samePronunciation(state(note), value)) { throw new Error("The host rejected the pronunciation or language override"); }
}

function metadata(note, key, value) {
    if (typeof value === "undefined") { note.removeScriptData(key); } else { note.setScriptData(key, value); }
}

function transaction(project, action) {
    project.newUndoRecord();
    var reversals = [];
    try {
        return action(function (reverse) { reversals.push(reverse); });
    } catch (error) {
        var failed = false;
        for (var i = reversals.length - 1; i >= 0; i -= 1) {
            try { reversals[i](); } catch (rollbackError) { failed = true; }
        }
        if (failed) { throw new Error(error.message + " — restore was incomplete. Use host Undo (Ctrl+Z)."); }
        throw error;
    }
}

function desired(row, modern, includeNative) {
    if (!row.thai && !includeNative) { return null; }
    if (row.thai || row.phonemes) {
        return { text: row.text, language: row.language, phonemes: mapping.validate(row.language, row.phonemes, modern) };
    }
    if (row.language !== "english" && row.language !== "japanese") {
        throw new Error("Choose English or Japanese for " + row.text);
    }
    return { text: row.text, language: row.language, phonemes: "" };
}

function selected(ctx) {
    return ctx.editor.getSelection().getSelectedNotes().slice().map(function (note) {
        if (note.getParent().getUUID() !== ctx.group.getUUID()) { throw new Error("Select notes in one active vocal group"); }
        return note;
    }).sort(function (a, b) {
        return a.getOnset() - b.getOnset() || a.getIndexInParent() - b.getIndexInParent();
    });
}

function fingerprint(notes, key) {
    return key + JSON.stringify(notes.map(function (note) { return [note.getIndexInParent(), state(note)]; }));
}

exports.selection = function (sv) {
    var ctx = context(sv);
    var notes = selected(ctx);
    return { states: notes.map(state), fingerprint: fingerprint(notes, ctx.key) };
};

exports.convert = function (sv, rows, alignment, fingerprintAtPreview, modern, includeNative) {
    var ctx = context(sv);
    var notes = selected(ctx);
    if (!notes.length) { throw new Error("Select notes first / เลือกโน้ตก่อน"); }
    if (fingerprint(notes, ctx.key) !== fingerprintAtPreview) {
        throw new Error("The selection or notes changed. Convert again before applying.");
    }
    if (!Array.isArray(alignment) || alignment.length !== notes.length) {
        throw new Error("Provide one alignment slot for every selected note");
    }
    var used = Object.create(null);
    var writes = [];
    alignment.forEach(function (rowIndex, index) {
        if (rowIndex === null) { return; }
        if (typeof rowIndex !== "number" || rowIndex % 1 || !rows[rowIndex] || used[rowIndex]) {
            throw new Error("Use each lyric row once, or enter - to skip a note");
        }
        used[rowIndex] = true;
        var next = desired(rows[rowIndex], modern, includeNative);
        if (next) {
            var before = state(notes[index]);
            if (!samePronunciation(before, next)) { writes.push({ note: notes[index], next: next, before: before }); }
        }
    });
    if (!writes.length) { return 0; }
    return transaction(ctx.project, function (undo) {
        writes.forEach(function (write) {
            var note = write.note;
            var existing = note.getScriptData(BACKUP);
            undo(function () { pronunciation(note, write.before); metadata(note, BACKUP, existing); });
            pronunciation(note, write.next);
            note.setScriptData(BACKUP, {
                before: existing && samePronunciation(write.before, existing.after) ? existing.before : write.before,
                after: write.next
            });
        });
        return writes.length;
    });
};

exports.restore = function (sv) {
    var ctx = context(sv);
    var notes = selected(ctx).map(function (note) {
        return { note: note, backup: note.getScriptData(BACKUP), current: state(note) };
    }).filter(function (entry) { return entry.backup; });
    if (!notes.length) { throw new Error("Select previously converted notes to restore"); }
    notes.forEach(function (entry) {
        if (!samePronunciation(entry.current, entry.backup.after)) {
            throw new Error("A selected pronunciation has since been edited. Deselect it or use host Undo.");
        }
    });
    return transaction(ctx.project, function (undo) {
        notes.forEach(function (entry) {
            var note = entry.note;
            undo(function () { pronunciation(note, entry.current); metadata(note, BACKUP, entry.backup); });
            pronunciation(note, entry.backup.before);
            metadata(note, BACKUP, undefined);
        });
        return notes.length;
    });
};

exports.dictionary = function (sv) {
    var data = sv.getProject().getScriptData(DICTIONARY);
    return data && typeof data === "object" ? data : {};
};

exports.saveDictionary = function (sv, data) {
    var project = sv.getProject();
    project.newUndoRecord();
    project.setScriptData(DICTIONARY, data);
};

exports.modern = function (sv) { return sv.getHostInfo().hostVersionNumber >= 0x020300; };

exports.anchor = function (sv) {
    var ctx = context(sv);
    var axis = ctx.project.getTimeAxis();
    var pulse = sv.QUARTER / 4;
    var offset = ctx.reference.getTimeOffset();
    var position = Math.max(offset, Math.round(axis.getBlickFromSeconds(sv.getPlayback().getPlayhead()) / pulse) * pulse);
    var meter = axis.getMeasureMarkAtBlick(position);
    return {
        key: ctx.key, position: position,
        bpm: axis.getTempoMarkAt(position).bpm, barPulses: meter.numerator * 16 / meter.denominator
    };
};

function notesIn(group) {
    var notes = [];
    for (var i = 0; i < group.getNumNotes(); i += 1) { notes.push(group.getNote(i)); }
    return notes;
}

function checkEditable(ctx) {
    var references = 0;
    for (var i = 0; i < ctx.project.getNumTracks(); i += 1) {
        var track = ctx.project.getTrack(i);
        for (var j = 0; j < track.getNumGroups(); j += 1) {
            var reference = track.getGroupReference(j);
            if (!reference.isInstrumental() && reference.getTarget().getUUID() === ctx.group.getUUID()) {
                references += 1;
            }
        }
    }
    if (references > 1) { throw new Error("This is a linked note group. Open an independent vocal group to generate notes."); }
}

function validatePlacement(ctx, writes, exclude) {
    var intervals = notesIn(ctx.group).filter(function (note) {
        return !exclude[note.getIndexInParent()];
    }).map(function (note) {
        return { start: note.getOnset(), end: note.getOnset() + note.getDuration(), generated: false };
    });
    writes.forEach(function (write) {
        if (write.pitch < 0 || write.pitch > 127 || write.start < 0 || write.duration <= 0) {
            throw new Error("A generated note is outside the editable range of this group");
        }
        intervals.push({ start: write.start, end: write.start + write.duration, generated: true });
    });
    intervals.sort(function (a, b) { return a.start - b.start; });
    var existingEnd = -Infinity;
    var generatedEnd = -Infinity;
    intervals.forEach(function (interval) {
        if (generatedEnd > interval.start || (interval.generated && existingEnd > interval.start)) {
            throw new Error("Generated notes overlap another note. Move the playhead or use an empty vocal group.");
        }
        if (interval.generated) { generatedEnd = interval.end; }
        else { existingEnd = Math.max(existingEnd, interval.end); }
    });
}

function placement(sv, anchor, note) {
    return {
        start: Math.round(anchor.local + note.pulse * sv.QUARTER / 4),
        duration: Math.round(note.length * sv.QUARTER / 4),
        pitch: note.pitch - anchor.pitchOffset
    };
}

exports.insert = function (sv, draft, modern) {
    var ctx = context(sv);
    if (ctx.key !== draft.anchor.key) { throw new Error("Return to the vocal group used to generate the preview"); }
    var start = draft.anchor.position;
    var last = draft.sections[draft.sections.length - 1];
    var duration = Math.round((last.start + last.span) * sv.QUARTER / 4);
    for (var i = 0; i < ctx.track.getNumGroups(); i += 1) {
        var existing = ctx.track.getGroupReference(i);
        if (existing.isMain() && !existing.getTarget().getNumNotes()) { continue; }
        if (existing.getOnset() < start + duration && existing.getEnd() > start) {
            throw new Error("The new vocal group overlaps a group on this track. Move the playhead or choose an empty vocal track.");
        }
    }
    var group = sv.create("NoteGroup");
    group.setName("Vocal Melody");
    var reference = sv.create("NoteGroupReference");
    reference.setTarget(group);
    reference.setTimeOffset(start);
    var batch = String(new Date().getTime()) + "/" + (++serial);
    var writes = [];
    draft.sections.forEach(function (section) {
        section.notes.forEach(function (entry, index) {
            var write = placement(sv, { local: 0, pitchOffset: 0 }, entry);
            write.value = desired(draft.phrases[section.source].rows[index], modern, true);
            write.tag = {
                id: batch + "/" + section.id, number: section.id, index: index, count: section.notes.length,
                start: section.start, span: section.span, chorus: section.chorus,
                origin: 0, options: draft.options
            };
            writes.push(write);
        });
    });
    validatePlacement({ group: group }, writes, {});
    writes.forEach(function (write) {
        var note = sv.create("Note");
        note.setTimeRange(write.start, write.duration);
        note.setPitch(write.pitch);
        pronunciation(note, write.value);
        note.setScriptData(GENERATED, write.tag);
        group.addNote(note);
    });
    reference.setTimeRange(start, duration);
    return transaction(ctx.project, function (undo) {
        var index = ctx.project.addNoteGroup(group);
        // Removing this library entry also removes any references attached to the track.
        undo(function () { ctx.project.removeNoteGroup(index); });
        ctx.track.addGroupReference(reference);
        return writes.length;
    });
};

exports.planSelectedPhrases = function (sv, seed) {
    var ctx = context(sv);
    checkEditable(ctx);
    var tags = Object.create(null);
    selected(ctx).forEach(function (note) {
        var tag = note.getScriptData(GENERATED);
        if (!tag) { throw new Error("Select only notes generated by this script"); }
        tags[tag.id] = tag;
    });
    if (!Object.keys(tags).length) { throw new Error("Select at least one generated note in each phrase"); }
    var byTag = Object.create(null);
    var exclude = Object.create(null);
    notesIn(ctx.group).forEach(function (note) {
        var tag = note.getScriptData(GENERATED);
        if (!tag || !tags[tag.id]) { return; }
        if (!byTag[tag.id]) { byTag[tag.id] = []; }
        byTag[tag.id].push({ note: note, tag: tag, before: state(note) });
        exclude[note.getIndexInParent()] = true;
    });
    var writes = [];
    Object.keys(tags).forEach(function (id) {
        var tag = tags[id];
        var entries = byTag[id].sort(function (a, b) { return a.tag.index - b.tag.index; });
        if (entries.length !== tag.count || entries.some(function (entry, index) { return entry.tag.index !== index; })) {
            throw new Error("Phrase " + tag.number + " has missing or duplicated generated notes");
        }
        var options = JSON.parse(JSON.stringify(tag.options));
        options.seed = seed;
        var regenerated = melody.regenerate(options, tag.count, tag.start, tag.span, tag.chorus, tag.number);
        entries.forEach(function (entry, index) {
            var write = placement(sv, { local: tag.origin, pitchOffset: ctx.reference.getPitchOffset() }, regenerated[index]);
            write.index = entry.note.getIndexInParent();
            write.id = id;
            write.before = entry.before;
            write.number = tag.number;
            writes.push(write);
        });
    });
    validatePlacement(ctx, writes, exclude);
    return { key: ctx.key, writes: writes };
};

exports.applySelectedPhrases = function (sv, draft) {
    var ctx = context(sv);
    if (ctx.key !== draft.key) { throw new Error("Return to the vocal group used for the preview"); }
    checkEditable(ctx);
    var exclude = Object.create(null);
    var notes = draft.writes.map(function (write) {
        var note = write.index < ctx.group.getNumNotes() && ctx.group.getNote(write.index);
        var tag = note && note.getScriptData(GENERATED);
        if (!tag || tag.id !== write.id || JSON.stringify(state(note)) !== JSON.stringify(write.before)) {
            throw new Error("The generated phrase changed. Preview it again.");
        }
        exclude[write.index] = true;
        return note;
    });
    validatePlacement(ctx, draft.writes, exclude);
    return transaction(ctx.project, function (undo) {
        draft.writes.forEach(function (write, index) {
            var note = notes[index];
            undo(function () {
                note.setTimeRange(write.before.onset, write.before.duration);
                note.setPitch(write.before.pitch);
            });
            note.setTimeRange(write.start, write.duration);
            note.setPitch(write.pitch);
        });
        return notes.length;
    });
};

exports.inspect = function (sv) {
    var ctx = context(sv);
    requireMethod(sv, "getPhonemesForGroup");
    var computed = sv.getPhonemesForGroup(ctx.reference);
    var attributes = typeof sv.getComputedAttributesForGroup === "function" ?
        sv.getComputedAttributesForGroup(ctx.reference) : [];
    if (!computed.length && !attributes.length) { return "Host analysis is pending or the group is empty. Try again after synthesis."; }
    var notes = selected(ctx);
    if (!notes.length) { notes = notesIn(ctx.group).slice(0, 24); }
    return notes.map(function (note) {
        var i = note.getIndexInParent();
        var details = attributes[i] && attributes[i].phonemes;
        return (i + 1) + ". " + note.getLyrics() + "  " + (details && details.length ?
            details.map(function (phone) { return phone.symbol + "[" + phone.language + "]"; }).join(" ") :
            computed[i] || "(pending)");
    }).join("\n");
};
