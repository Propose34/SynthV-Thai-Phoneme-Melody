"use strict";

var styles = {
    "J-Pop": { rhythms: [[2, 2, 4, 2, 2, 4], [2, 4, 2, 2, 2, 4]], shapes: [[0, 2, 4, 3, 2, 0], [0, 1, 3, 4, 2, 1]], hold: 6, rest: 2 },
    "Glitch Pop": { rhythms: [[1, 1, 2, 1, 3, 2], [2, 1, 1, 3, 1, 2]], shapes: [[0, 0, 4, 0, 5, 2], [0, 2, 0, 0, 4, 1]], hold: 3, rest: 3, gate: 0.65 },
    "Brainrot Pop": { rhythms: [[2, 2, 2, 2, 4, 4], [2, 1, 1, 4, 2, 2]], shapes: [[0, 0, 2, 0, 0, 2], [0, 2, 0, 2, 0, 2]], hold: 4, rest: 2 },
    "Rap": { rhythms: [[1, 1, 2, 1, 1, 2, 2, 2], [2, 1, 1, 2, 1, 1, 2, 2]], shapes: [[0, 0, 0, 1, 0, 0, -1], [0, 0, 1, 0, 0, -1, 0]], hold: 2, rest: 3 },
    "Kawaii Pop": { rhythms: [[2, 1, 1, 2, 2, 4], [2, 2, 1, 1, 2, 4]], shapes: [[0, 3, 2, 4, 3, 0], [0, 4, 2, 3, 2, 4]], hold: 5, rest: 2 },
    "Experimental Pop": { rhythms: [[3, 1, 5, 2, 3, 1], [1, 5, 2, 3, 2, 4]], shapes: [[0, 4, -2, 5, -1, 3], [0, -3, 4, 1, 5, -2]], hold: 5, rest: 3 }
};
var scales = {
    major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10],
    dorian: [0, 2, 3, 5, 7, 9, 10], mixolydian: [0, 2, 4, 5, 7, 9, 10],
    pentatonic: [0, 2, 4, 7, 9], "minor pentatonic": [0, 3, 5, 7, 10]
};
var pitchClass = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
var chordTypes = {
    "": [0, 4, 7], m: [0, 3, 7], dim: [0, 3, 6], aug: [0, 4, 8],
    sus2: [0, 2, 7], sus4: [0, 5, 7], "7": [0, 4, 7, 10],
    maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10], m7b5: [0, 3, 6, 10]
};

function mod(value, base) { return ((value % base) + base) % base; }

function root(letter, accidental) {
    return mod(pitchClass[letter.toUpperCase()] + (accidental === "#" ? 1 : accidental === "b" ? -1 : 0), 12);
}

function pitch(value) {
    var text = String(value).trim();
    if (/^\d+$/.test(text)) { return Number(text); }
    var match = /^([A-Ga-g])([#b]?)(-?\d)$/.exec(text);
    if (!match) { throw new Error("Use MIDI numbers or note names such as A3 and E5"); }
    var accidental = match[2] === "#" ? 1 : match[2] === "b" ? -1 : 0;
    return (Number(match[3]) + 1) * 12 + pitchClass[match[1].toUpperCase()] + accidental;
}

function progression(input, tonic) {
    var text = String(input || "").trim().replace(/♯/g, "#").replace(/♭/g, "b");
    if (!text) { return [{ name: "", pcs: [], bars: 1 }]; }
    return text.split(/[\s,|]+/).filter(Boolean).map(function (token) {
        var match = /^([A-Ga-g])([#b]?)(m7b5|maj7|m7|dim|aug|sus2|sus4|7|m)?(?::([1-8]))?$/.exec(token);
        if (!match) { throw new Error("Invalid chord “" + token + "”. Example: C Am:2 F G7"); }
        return {
            name: token, bars: Number(match[4] || 1),
            pcs: chordTypes[match[3] || ""].map(function (interval) {
                return mod(root(match[1], match[2]) + interval - tonic, 12);
            })
        };
    });
}

function random(seed) {
    var state = (seed ^ 0x9e3779b9) >>> 0 || 1;
    function next() {
        state ^= state << 13;
        state ^= state >>> 17;
        state = (state ^ (state << 5)) >>> 0;
        return state / 4294967296;
    }
    for (var i = 0; i < 5; i += 1) { next(); }
    return next;
}

function settings(options) {
    var key = /^([A-Ga-g])([#b]?)$/.exec(String(options.key).trim().replace("♯", "#").replace("♭", "b"));
    if (!key || !Object.prototype.hasOwnProperty.call(scales, options.scale) ||
            !Object.prototype.hasOwnProperty.call(styles, options.style)) {
        throw new Error("Choose a valid key, scale and melody style");
    }
    var low = pitch(options.low);
    var high = pitch(options.high);
    var tonic = root(key[1], key[2]);
    if (low < 0 || high > 127 || high < low) { throw new Error("Vocal range must be ordered and within MIDI 0–127"); }
    var allowed = [];
    for (var note = low; note <= high; note += 1) {
        if (scales[options.scale].indexOf(mod(note - tonic, 12)) >= 0) { allowed.push(note); }
    }
    if (!allowed.length) { throw new Error("Vocal range contains no notes in this key and scale"); }
    var seed = Number(options.seed);
    if (!/^\d+$/.test(String(options.seed).trim()) || seed > 4294967295) {
        throw new Error("Use a seed between 0 and 4294967295");
    }
    var bar = Number(options.barPulses || 16);
    if (bar < 2 || bar > 64 || bar !== Math.floor(bar)) { throw new Error("Unsupported project time signature"); }
    var chords = progression(options.chords, tonic);
    if (!chords.length) { throw new Error("Enter chords or clear the chord field"); }
    return {
        style: styles[options.style], allowed: allowed, tonic: tonic, chords: chords,
        bars: chords.reduce(function (total, chord) { return total + chord.bars; }, 0),
        seed: seed, bar: bar, slower: Number(options.bpm) <= 85
    };
}

function chordAt(config, pulse) {
    var bar = mod(Math.floor(pulse / config.bar), config.bars);
    for (var i = 0; i < config.chords.length; i += 1) {
        if (bar < config.chords[i].bars) { return config.chords[i].pcs; }
        bar -= config.chords[i].bars;
    }
    return [];
}

function pickPitch(config, preferred, previous, chord, accent, cadence) {
    var score = Infinity;
    var best = config.allowed[0];
    config.allowed.forEach(function (note, index) {
        var pc = mod(note - config.tonic, 12);
        var harmonic = chord.length ? chord.indexOf(pc) >= 0 : pc === 0 || pc === 7;
        var cost = Math.abs(index - preferred) * 1.15 + Math.abs(note - previous) * 0.09;
        if (accent || cadence) { cost += harmonic ? 0 : cadence ? 5 : 3; }
        if (cost < score) { score = cost; best = note; }
    });
    return best;
}

function phrase(config, count, start, seed, chorus, span) {
    var rng = random(seed);
    var style = config.style;
    var rhythm = style.rhythms[Math.floor(rng() * style.rhythms.length)];
    var shape = style.shapes[Math.floor(rng() * style.shapes.length)];
    var direction = chorus || rng() > 0.28 ? 1 : -1;
    var center = Math.floor((config.allowed.length - 1) * (chorus ? 0.57 : 0.40));
    center += Math.floor(rng() * 5) - 2;
    var durations = [];
    for (var i = 0; i < count; i += 1) {
        var length = rhythm[i % rhythm.length];
        if (config.slower && length >= 4) { length -= 1; }
        durations.push(i === count - 1 ? Math.max(length, style.hold) : length);
    }
    var total = durations.reduce(function (sum, length) { return sum + length; }, 0);
    var scale = span && total + style.rest > span ? (span - 1) / total : 1;
    if (scale <= 0 || span && count >= span) { throw new Error("Selected phrase is too short for its note count"); }
    var pulse = start;
    var previous = config.allowed[Math.max(0, Math.min(config.allowed.length - 1, center))];
    var notes = durations.map(function (duration, index) {
        var last = index === count - 1;
        var preferred = center + direction * shape[index % shape.length];
        if (!chorus && index % 4 === 2 && rng() > 0.7) { preferred += direction; }
        var midi = pickPitch(config, preferred, previous, chordAt(config, pulse), pulse % 4 === 0 || index === 0, last);
        var length = Math.max(1, Math.floor(duration * scale));
        var result = { pulse: pulse, length: Math.max(1, Math.floor(length * (last ? 1 : style.gate || 1))), pitch: midi };
        pulse += length;
        previous = midi;
        return result;
    });
    return { notes: notes, span: span || Math.ceil((pulse - start + style.rest) / config.bar) * config.bar };
}

exports.styles = Object.keys(styles);
exports.scales = Object.keys(scales);
exports.generate = function (phrases, options, repeat, previous, only) {
    var config = settings(options);
    if (repeat !== Math.floor(repeat) || repeat < 1 || repeat > 4) { throw new Error("Chorus repeat must be 1–4"); }
    var cursor = 0;
    var arrangement = [];
    var index = 0;
    while (index < phrases.length) {
        var end = index + 1;
        if (phrases[index].chorus) {
            while (end < phrases.length && phrases[end].chorus) { end += 1; }
        }
        var copies = phrases[index].chorus ? repeat : 1;
        for (var copy = 0; copy < copies; copy += 1) {
            for (var source = index; source < end; source += 1) {
                var number = arrangement.length + 1;
                var older = previous && previous[number - 1];
                var seed = (config.seed + (phrases[source].chorus ? source : number) * 2654435761) >>> 0;
                var result = older && only && !only[number] ? older :
                    phrase(config, phrases[source].rows.length, cursor, seed, phrases[source].chorus, older && older.span);
                result.id = number;
                result.start = cursor;
                result.source = source;
                result.chorus = phrases[source].chorus;
                arrangement.push(result);
                cursor += result.span;
            }
        }
        index = end;
    }
    if (arrangement.reduce(function (total, section) { return total + section.notes.length; }, 0) > 1200) {
        throw new Error("Reduce chorus repeats or lyric length (maximum 1,200 notes)");
    }
    return arrangement;
};

exports.regenerate = function (options, count, start, span, chorus, id) {
    var config = settings(options);
    return phrase(config, count, start, (config.seed + id * 2654435761) >>> 0, chorus, span).notes;
};
