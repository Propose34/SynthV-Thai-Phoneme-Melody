"use strict";

var lyrics = require("./lyrics");
var host = require("./host");
var mapping = require("./mapping");
var melody = require("./melody");
var normalize = require("./normalize");

var title = "Thai Phoneme & Melody / โฟนีมไทย";
var nativeLanguages = ["english", "japanese"];

function field(name, label, value, type, choices) {
    var result = { name: name, label: label, type: type || "TextBox", "default": value };
    if (choices) { result.choices = choices; }
    if (type === "TextArea") { result.height = 135; }
    if (type === "CheckBox") { result.text = label; }
    return result;
}

function accepted(result) {
    return result && (result.status === true || result.status === 1 || /^(ok|yes)$/i.test(result.status));
}

function dialog(sv, heading, message, widgets) {
    var result = sv.showCustomDialog({ title: heading, message: message, buttons: "OkCancel", widgets: widgets });
    return accepted(result) ? result.answers : null;
}

function flatten(phrases) {
    return Array.prototype.concat.apply([], phrases.map(function (phrase) { return phrase.rows; }));
}

function rowText(row, index, tones) {
    var pronunciation = row.thai || row.phonemes ?
        (row.ipa ? " /" + row.ipa + "/" : "") + " · " + (row.language || "?") + " · " + (row.phonemes || "(enter phonemes)") :
        " · " + row.language;
    return (index + 1) + ". " + row.text + pronunciation +
        (tones && row.toneHint ? " · " + row.tone + " (" + row.toneHint + ")" : "") +
        (row.warning ? "  ⚠ " + row.warning : "") +
        (row.alternatives && row.alternatives.length > 1 ? "  [" + row.alternatives.length + " candidates]" : "");
}

function alignment(input, count, rows) {
    var tokens = String(input).trim().split(/[\s,|]+/);
    if (!count || tokens.length !== count) { throw new Error("Enter one number or - per selected note"); }
    return tokens.map(function (token) {
        if (token === "-") { return null; }
        if (!/^\d+$/.test(token) || !rows[Number(token) - 1]) { throw new Error("Unknown lyric row " + token); }
        return Number(token) - 1;
    });
}

function phraseIds(input, max) {
    var chosen = Object.create(null);
    String(input).trim().split(/[\s,]+/).forEach(function (part) {
        if (!/^[1-9][0-9]*$/.test(part) || Number(part) > max) { throw new Error("Enter valid phrase numbers separated by commas"); }
        chosen[Number(part)] = true;
    });
    return chosen;
}

function midiName(note) {
    return "C C# D D# E F F# G G# A A# B".split(" ")[note % 12] + (Math.floor(note / 12) - 1);
}

function settings(ask, state) {
    var opts = state.options;
    return ask("Settings / ตั้งค่า", "One chord per bar from the playhead. Add :2 to hold a chord for two bars.",
        [
            field("style", "Melody style / สไตล์", melody.styles.indexOf(opts.style), "ComboBox", melody.styles),
            field("key", "Key / คีย์", opts.key),
            field("scale", "Scale / สเกล", melody.scales.indexOf(opts.scale), "ComboBox", melody.scales),
            field("low", "Lowest note / โน้ตต่ำสุด", opts.low),
            field("high", "Highest note / โน้ตสูงสุด", opts.high),
            field("chords", "Chords / คอร์ด (optional)", opts.chords),
            field("seed", "Seed / ค่าเริ่มสุ่ม", opts.seed),
            field("repeat", "Chorus repeats (1–4) / จำนวนรอบฮุก", String(state.repeat)),
            field("thai", "Thai phoneme language / ภาษาสำหรับโฟนีมไทย", state.thai,
                "ComboBox", ["Auto / อัตโนมัติ"].concat(mapping.languages)),
            field("latin", "Latin text language / ภาษาอักษรละติน", state.latin,
                "ComboBox", ["English", "Japanese (romaji)"]),
            field("native", "Write Japanese/English lyrics when converting selected notes", state.native, "CheckBox"),
            field("tones", "Show tone contour hints / แสดงแนวเสียงวรรณยุกต์", state.tones, "CheckBox")
        ], function (result) {
            opts.style = melody.styles[result.style];
            opts.key = result.key;
            opts.scale = melody.scales[result.scale];
            opts.low = result.low;
            opts.high = result.high;
            opts.chords = result.chords;
            opts.seed = result.seed;
            state.repeat = Number(result.repeat);
            state.thai = result.thai;
            state.latin = result.latin;
            state.native = result.native;
            state.tones = result.tones;
            return "Settings saved. Generate or Convert to use them in a new preview.";
        });
}

function dictionaryEditor(sv, ask) {
    var entries = host.dictionary(sv);
    var rows = Object.keys(entries).sort().map(function (key) {
        return [key, entries[key].language, entries[key].phonemes].join(" | ");
    });
    return ask("Pronunciation dictionary / พจนานุกรม",
        "One Thai syllable per line as Thai | language | phonemes. Copy this text into another project to reuse it. This editor uses 2.1.2 phoneme symbols.",
        [field("entries", "Dictionary entries", rows.join("\n"), "TextArea")], function (answer) {
            if (String(answer.entries).length > 30000) { throw new Error("Dictionary input is too long"); }
            var parsed = Object.create(null);
            String(answer.entries).split(/\r?\n/).forEach(function (line, index) {
                if (!line.trim()) { return; }
                var fields = line.split("|").map(function (value) { return value.trim(); });
                var key = normalize.thai(fields[0]);
                if (fields.length !== 3 || !/^[ก-๎]{1,24}$/.test(key) || parsed[key]) {
                    throw new Error("Check dictionary line " + (index + 1) + " for format or duplication");
                }
                parsed[key] = { language: fields[1], phonemes: mapping.validate(fields[1], fields[2], false) };
            });
            host.saveDictionary(sv, JSON.parse(JSON.stringify(parsed)));
            return "Dictionary saved to this project. Convert or Generate to reload it.";
        });
}

function editRow(sv, ask, rows, modern, showTones, render) {
    return ask("Pronunciation editor / แก้การออกเสียง", "Choose the numbered lyric row.",
        [field("row", "Syllable / พยางค์", 0, "ComboBox",
            rows.map(function (row, index) { return (index + 1) + ". " + row.text; }))], function (picked) {
            var row = rows[picked.row];
            var candidates = row.alternatives || [];
            var languages = row.thai ? mapping.languages : nativeLanguages;
            return ask(title, rowText(row, picked.row, showTones), [
                field("candidate", "Candidate / ตัวเลือก", 0, "ComboBox", ["Keep / edit below"].concat(
                    candidates.map(function (choice) {
                        return choice.language + " · " + choice.phonemes + (choice.notes ? " · " + choice.notes : "");
                    }))),
                field("language", "Language / ภาษา", Math.max(0, languages.indexOf(row.language)), "ComboBox", languages),
                field("phonemes", "Phonemes / โฟนีม", row.phonemes || ""),
                field("approve", "I checked this pronunciation and syllable boundary", false, "CheckBox"),
                field("save", "Save this Thai pronunciation to the project dictionary", false, "CheckBox")
            ], function (answer) {
                var candidate = candidates[answer.candidate - 1];
                var language = candidate ? candidate.language : languages[answer.language];
                var phonemes = candidate ? candidate.phonemes : String(answer.phonemes).trim();
                if (phonemes || row.thai) { phonemes = mapping.validate(language, phonemes, modern); }
                if (answer.save && row.thai) {
                    var dictionary = host.dictionary(sv);
                    dictionary[row.text] = { language: language, phonemes: mapping.toLegacy(language, phonemes, modern) };
                    host.saveDictionary(sv, dictionary);
                }
                row.language = language;
                row.phonemes = phonemes;
                if (answer.approve) { row.warning = ""; }
                render();
                return "Pronunciation updated";
            });
        });
}

function controller(sv, ask) {
    var state = {
        options: { style: "J-Pop", key: "C", scale: "major", low: "A3", high: "E5", chords: "", seed: "42" },
        repeat: 2, thai: 0, latin: 0, native: false, tones: false
    };
    var draft = null;
    var output = "";
    var modern = host.modern(sv);

    function parse(text, forMelody) {
        return lyrics.parse(text, {
            modern: modern, forMelody: forMelody, custom: host.dictionary(sv),
            thaiLanguage: mapping.languages[state.thai - 1], latinLanguage: nativeLanguages[state.latin]
        });
    }

    function render() {
        if (!draft) { return; }
        if (draft.mode === "replace") {
            output = "Apply will replace pitch and timing only in the selected generated phrases.\n" +
                draft.writes.map(function (write) {
                    return "Phrase " + write.number + " · " + write.before.text + " · " +
                        midiName(write.pitch) + " · beat " + (write.start / sv.QUARTER).toFixed(2) +
                        " · " + (write.duration / sv.QUARTER).toFixed(2) + " beats";
                }).join("\n");
            return;
        }
        var rows = flatten(draft.phrases);
        var heading = draft.mode === "convert" ?
            draft.selection.states.length + " selected notes / " + rows.length + " lyric rows" +
                (draft.selection.states.length !== rows.length ?
                    (draft.alignment ? " · Manual alignment set." : " · ⚠ Set alignment before applying.") : "") :
            draft.anchor.bpm + " BPM · " + draft.options.style + " · seed " + draft.options.seed +
                " · start beat " + (draft.anchor.position / sv.QUARTER).toFixed(2);
        if (draft.mode === "melody") {
            heading += "\n" + draft.sections.map(function (section) {
                return "Phrase " + section.id + (section.chorus ? " [chorus]" : "") + " · beat " +
                    ((draft.anchor.position / sv.QUARTER) + section.start / 4).toFixed(2) + " · " +
                    section.notes.map(function (note) { return midiName(note.pitch) + "/" + note.length / 4; }).join(" ");
            }).join("\n");
        }
        output = heading + "\n\n" + rows.map(function (row, index) {
            return rowText(row, index, state.tones);
        }).join("\n");
    }

    function current(text) {
        if (!draft || (draft.mode !== "replace" && draft.text !== text)) {
            throw new Error("Generate or convert the current lyrics first");
        }
        return draft;
    }

    var actions = {
        settings: function () { return settings(ask, state); },
        convert: function (text) {
            var phrases = parse(text, false);
            var selection = host.selection(sv);
            var rows = flatten(phrases);
            draft = { mode: "convert", text: text, selection: selection, phrases: phrases, native: state.native,
                alignment: rows.length === selection.states.length ? rows.map(function (row, i) { return i; }) : null };
            render();
            return "Review pronunciation / ตรวจการออกเสียง";
        },
        generate: function (text) {
            var anchor = host.anchor(sv);
            var phrases = parse(text, true);
            var opts = JSON.parse(JSON.stringify(state.options));
            opts.bpm = anchor.bpm;
            opts.barPulses = anchor.barPulses;
            var sections = melody.generate(phrases, opts, state.repeat);
            draft = { mode: "melody", text: text, phrases: phrases, anchor: anchor, options: opts, sections: sections,
                repeat: state.repeat };
            render();
            return "Melody ready to preview / สร้างตัวอย่างทำนองแล้ว";
        },
        regenerate: function (text) {
            var preview = draft && draft.mode === "melody" && draft.text === text ? draft : null;
            var choices = preview ? ["All preview phrases", "Numbered preview phrases", "Selected Piano Roll phrases"] :
                ["Selected Piano Roll phrases"];
            var seed = Number(preview ? preview.options.seed : state.options.seed);
            return ask("Regenerate / สร้างใหม่", "For an applied melody, select any generated note in each phrase first.",
                [
                    field("target", "Regenerate", 0, "ComboBox", choices),
                    field("numbers", "Preview phrase numbers (e.g. 2, 4)", ""),
                    field("seed", "New seed", String((seed + 1) >>> 0))
                ], function (answer) {
                    if (!preview || answer.target === 2) {
                        draft = host.planSelectedPhrases(sv, answer.seed);
                        draft.mode = "replace";
                    } else {
                        var only = answer.target === 1 ? phraseIds(answer.numbers, preview.sections.length) : null;
                        var options = JSON.parse(JSON.stringify(preview.options));
                        options.seed = answer.seed;
                        var sections = melody.generate(preview.phrases, options, preview.repeat, preview.sections, only);
                        preview.options = options;
                        preview.sections = sections;
                    }
                    state.options.seed = answer.seed;
                    render();
                    return "Variation ready to preview / ทำนองทางเลือกพร้อมแล้ว";
                });
        },
        align: function (text) {
            var view = current(text);
            if (view.mode !== "convert") { throw new Error("Use Convert to preview the selected notes first"); }
            var rows = flatten(view.phrases);
            var count = view.selection.states.length;
            if (!count) { throw new Error("Select notes in the Piano Roll and Convert again"); }
            var fill = view.alignment || view.selection.states.map(function (note, index) {
                return index < rows.length ? index : null;
            });
            return ask("Manual alignment / จับคู่โน้ต",
                "Enter one lyric row number per note in time order. Use - to leave a note untouched. Unlisted lyric rows are skipped.",
                [
                    field("map", count + " notes · " + rows.length + " lyric rows", fill.map(function (entry) {
                        return entry === null ? "-" : String(entry + 1);
                    }).join(" "), "TextArea"),
                    field("notes", "Selected note order (reference)", view.selection.states.map(function (note, index) {
                        return (index + 1) + ". " + note.text + " · " + midiName(note.pitch);
                    }).join("\n"), "TextArea")
                ], function (answer) {
                    var proposed = alignment(answer.map, count, rows);
                    var assigned = proposed.filter(function (entry) { return entry !== null; });
                    if (assigned.some(function (entry, index) { return assigned.indexOf(entry) !== index; })) {
                        throw new Error("Each lyric row can be assigned to one note");
                    }
                    view.alignment = proposed;
                    render();
                    return "Alignment set for " + count + " selected notes";
                });
        },
        edit: function (text) {
            var view = current(text);
            if (view.mode === "replace") { throw new Error("Phrase regeneration retains the existing pronunciation"); }
            return editRow(sv, ask, flatten(view.phrases), modern, state.tones, render);
        },
        dictionary: function () {
            return dictionaryEditor(sv, ask);
        },
        inspect: function () {
            output = host.inspect(sv);
            return "Synthesizer V phonemes / โฟนีมจากโปรแกรม";
        },
        restore: function () {
            return "Restored " + host.restore(sv) + " selected notes";
        },
        apply: function (text) {
            var view = current(text);
            if (view.mode === "replace") {
                var replaced = host.applySelectedPhrases(sv, view);
                draft = null;
                output = "";
                return "Regenerated " + replaced + " notes in the selected phrases";
            }
            var rows = flatten(view.phrases);
            if (view.mode === "convert" && !view.alignment) {
                throw new Error("Note count differs from the lyric count. Set manual alignment first.");
            }
            var active = view.mode === "melody" ? rows : view.alignment.filter(function (index) {
                return index !== null && (rows[index].thai || view.native);
            }).map(function (index) { return rows[index]; });
            var warnings = active.filter(function (row) { return row.warning; });
            function applyReviewed() {
                var count = view.mode === "melody" ? host.insert(sv, view, modern) :
                    host.convert(sv, rows, view.alignment, view.selection.fingerprint, modern, view.native);
                draft = null;
                return (view.mode === "melody" ? "Inserted " : "Updated ") + count + " notes";
            }
            if (warnings.length) {
                return ask("Review warnings / ตรวจคำเตือน",
                    "Confirm these readings after checking them. A Thai row without valid phonemes still requires editing.",
                    [field("warnings", "Review", warnings.map(function (row) {
                        return row.text + " · " + row.warning;
                    }).join("\n"), "TextArea"),
                    field("ok", "I reviewed these readings", false, "CheckBox")], function (approved) {
                        return approved.ok ? applyReviewed() : "Review or edit the flagged rows before applying";
                    });
            }
            return applyReviewed();
        }
    };

    return {
        run: function (name, text) { return actions[name](text); },
        preview: function () { return output; }
    };
}

var controls = [
    ["convert", "Convert"], ["generate", "Generate"],
    ["regenerate", "Regenerate"], ["settings", "Settings"],
    ["edit", "Edit Pronunciation"], ["align", "Align Notes"],
    ["apply", "Apply"], ["restore", "Restore"],
    ["dictionary", "Dictionary"], ["inspect", "Host Phonemes"]
];

function panelSession(sv) {
    var form = null;
    var busy = false;
    var work = controller(sv, ask);
    function widget(value) {
        var binding = sv.create("WidgetValue");
        binding.setValue(value);
        return binding;
    }
    function box(columns) { return { type: "Container", columns: columns }; }
    var text = widget("");
    var preview = widget("");
    var status = widget("Enter lyrics, then Generate or Convert.");

    function run(action) {
        try {
            var message = action();
            if (message) { status.setValue(message); }
        } catch (error) {
            status.setValue(String(error.message || error));
        }
        preview.setValue(work.preview());
    }

    function ask(heading, message, fields, accept) {
        if (typeof sv.showCustomDialogAsync === "function") {
            busy = true;
            try {
                sv.showCustomDialogAsync({ title: heading, message: message, buttons: "OkCancel", widgets: fields },
                    function (result) {
                        busy = false;
                        if (accepted(result)) {
                            run(function () { return accept(result.answers); });
                        }
                    });
                return "";
            } catch (error) { busy = false; }
        }
        form = { heading: heading, message: message, fields: fields, accept: accept };
        sv.refreshSidePanel();
        return "";
    }

    function pushButton(label, action) {
        var binding = widget(false);
        binding.setValueChangeCallback(function () {
            if (!busy) { run(action); }
        });
        return { type: "Button", text: label, width: 0.5, value: binding };
    }

    var example = widget(false);
    example.setValueChangeCallback(function () {
        if (!String(text.getValue()).trim()) {
            text.setValue("ฉันชอบเธอ だいすき\n[chorus]\nอีกครั้ง one more time");
            status.setValue("Example loaded. Click Generate to preview it.");
        } else {
            status.setValue("Clear the lyrics field to load the example.");
        }
    });
    var mainRows = [
        { type: "Label", text: "Lyrics / เนื้อร้อง" },
        box([{ type: "TextArea", height: 90, value: text }]),
        box([{ type: "Button", text: "Load Example / ตัวอย่าง", value: example }])
    ];
    function button(item) {
        return pushButton(item[1], function () { return work.run(item[0], text.getValue()); });
    }
    for (var i = 0; i < controls.length; i += 2) {
        mainRows.push(box([button(controls[i]), button(controls[i + 1])]));
    }
    mainRows.push(box([{ type: "TextArea", height: 62, value: status }]));
    mainRows.push({ type: "Label", text: "Preview / ตัวอย่าง" });
    mainRows.push(box([{ type: "TextArea", height: 170, value: preview }]));

    function inlineForm(active) {
        var rows = [{ type: "Label", text: active.heading }];
        rows.push(box([{ type: "TextArea", height: 64, value: widget(active.message) }]));
        var values = Object.create(null);
        active.fields.forEach(function (entry) {
            var value = widget(entry["default"]);
            values[entry.name] = value;
            if (entry.type !== "CheckBox") { rows.push({ type: "Label", text: entry.label }); }
            rows.push(box([{
                type: entry.type, text: entry.text, value: value, choices: entry.choices, height: entry.height
            }]));
        });
        function close() {
            form = null;
            sv.refreshSidePanel();
        }
        var buttons = [pushButton("OK", function () {
            var answers = {};
            Object.keys(values).forEach(function (key) { answers[key] = values[key].getValue(); });
            close();
            return active.accept(answers);
        }), pushButton("Cancel", close)];
        rows.splice(1, 0, box(buttons));
        return rows;
    }
    return function () {
        return { title: "Thai Phoneme & Melody", rows: form ? inlineForm(form) : mainRows };
    };
}

var activePanel;
exports.panel = function (sv) {
    if (!activePanel) { activePanel = panelSession(sv); }
    return activePanel();
};

exports.dialog = function (sv) {
    var work = controller(sv, function (heading, message, widgets, accept) {
        var answer = dialog(sv, heading, message, widgets);
        return answer ? accept(answer) : "";
    });
    var text = "";
    var status = "Choose an action and press OK. Press Cancel to close.";
    var action = 0;
    try {
        while (true) {
            var response = dialog(sv, title, status, [
                field("lyrics", "Lyrics / เนื้อร้อง", text, "TextArea"),
                field("action", "Action / คำสั่ง", action, "ComboBox", controls.map(function (item) { return item[1]; })),
                field("preview", "Preview / ตัวอย่าง", work.preview(), "TextArea")
            ]);
            if (!response) { break; }
            text = response.lyrics;
            action = response.action;
            try { status = work.run(controls[action][0], text) || status; }
            catch (error) { status = String(error.message || error); }
        }
    } finally {
        sv.finish();
    }
};
