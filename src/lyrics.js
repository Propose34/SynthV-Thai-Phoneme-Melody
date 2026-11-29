"use strict";

var normalize = require("./normalize");
var segment = require("./segment");
var mapping = require("./mapping");

var englishCounts = {
    hello: 2, again: 2, together: 3, forever: 3, beautiful: 3, tonight: 2,
    never: 2, always: 2, music: 2, rhythm: 2, melody: 3, dancing: 2, love: 1,
    one: 1, more: 1, time: 1, every: 2, little: 2, heartbeat: 2, kawaii: 3,
    you: 1, the: 1, fire: 1, world: 1, smile: 1, through: 1
};

function english(text, forMelody) {
    var spelling = text.toLowerCase().replace(/[^a-z']/g, "");
    var known = Object.prototype.hasOwnProperty.call(englishCounts, spelling);
    var rough = spelling.replace(/([^aeiou])e$/, "$1").match(/[aeiouy]+/g);
    var count = forMelody ? (known ? englishCounts[spelling] : Math.max(1, rough ? rough.length : 1)) : 1;
    var rows = [];
    for (var i = 0; i < count; i += 1) {
        rows.push({
            text: i === 0 ? text : "+", language: "english", phonemes: "",
            warning: forMelody && !known && count > 1 ? "Check English syllable count in the Piano Roll" : ""
        });
    }
    return rows;
}

function japanese(text) {
    if (/[\u3400-\u9fff]/.test(text)) {
        return [{ text: text, language: "japanese", warning: "Kanji reading and note count need review; use kana" }];
    }
    var units = [];
    var small = "ゃゅょぁぃぅぇぉゎャュョァィゥェォヮ゙゚";
    var closure = "";
    text.split("").forEach(function (character) {
        if (character === "っ" || character === "ッ") {
            closure += character;
        } else if (units.length && small.indexOf(character) >= 0) {
            units[units.length - 1] += character;
        } else {
            units.push(closure + character);
            closure = "";
        }
    });
    if (closure) {
        if (units.length) { units[units.length - 1] += closure; } else { units.push(closure); }
    }
    return units.map(function (unit) { return { text: unit, language: "japanese", phonemes: "" }; });
}

exports.parse = function (input, options) {
    if (String(input).length > 6000) { throw new Error("Limit input to 6,000 characters"); }
    var lines = normalize.text(input).split("\n");
    var chorus = false;
    var count = 0;
    var phrases = [];
    lines.forEach(function (line) {
        if (/^\s*\[(chorus|hook|ฮุก)\]\s*$/i.test(line)) { chorus = true; return; }
        if (/^\s*\[(verse|bridge|end|ท่อน)\]\s*$/i.test(line)) { chorus = false; return; }
        var tokens = line.match(/[ก-ๅ็-๎]+|ๆ|[\u3041-\u30fa\u30fc\u3400-\u9fff]+|[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*|\+/g) || [];
        if (!tokens.length) { return; }
        var rows = [];
        tokens.forEach(function (token) {
            if (/^[ก-๎]/.test(token)) {
                if (token === "ๆ" && rows.length && rows[rows.length - 1].thai) {
                    var repeat = JSON.parse(JSON.stringify(rows[rows.length - 1]));
                    repeat.text = "ๆ";
                    repeat.warning = "Check repetition scope";
                    rows.push(repeat);
                } else {
                    rows = rows.concat(segment.thai(token, options.custom).map(function (sound) {
                        return mapping.row(sound, options.modern, options.thaiLanguage);
                    }));
                }
            } else if (/[\u3041-\u30fc\u3400-\u9fff]/.test(token)) {
                rows = rows.concat(japanese(token));
            } else if (options.latinLanguage === "japanese") {
                rows.push({ text: token, language: "japanese", phonemes: "" });
            } else {
                rows = rows.concat(english(token, options.forMelody));
            }
        });
        count += rows.length;
        if (count > 500) { throw new Error("Limit input to 500 syllables"); }
        phrases.push({ chorus: chorus, text: line, rows: rows });
    });
    if (!phrases.length) { throw new Error("Enter lyrics / กรุณาใส่เนื้อร้อง"); }
    return phrases;
};
