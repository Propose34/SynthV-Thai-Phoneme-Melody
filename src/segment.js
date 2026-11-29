"use strict";

var thai = require("./thai");
var dictionary = require("./dictionary");

exports.thai = function (text, custom) {
    var paths = [{ cost: 0, rows: [], ways: 1 }];
    for (var end = 1; end <= text.length; end += 1) {
        var best = null;
        for (var start = Math.max(0, end - 24); start < end; start += 1) {
            var part = text.slice(start, end);
            var choices = [];
            if (custom && custom[part]) {
                var entry = Object.prototype.hasOwnProperty.call(dictionary.words, part) ? dictionary.read(part) : [];
                var sound = entry.length === 1 ? entry[0] : thai.read(part)[0];
                sound = sound || { text: part };
                sound.custom = custom[part];
                sound.warning = "";
                choices.push({ rows: [sound], cost: 0 });
            } else if (Object.prototype.hasOwnProperty.call(dictionary.words, part)) {
                // Prefer one reviewed word over multiple dictionary fragments.
                choices.push({ rows: dictionary.read(part), cost: 1 });
            } else {
                thai.read(part).forEach(function (sound) {
                    choices.push({ rows: [sound], cost: sound.warning ? 22 : 6 });
                });
            }
            if (start === end - 1) {
                choices.push({ rows: [{ text: part, warning: "Unknown spelling; enter phonemes or correct the text" }], cost: 100 });
            }
            choices.forEach(function (choice) {
                var cost = paths[start].cost + choice.cost;
                if (!best || cost < best.cost) {
                    best = { cost: cost, rows: paths[start].rows.concat(choice.rows), ways: paths[start].ways };
                } else if (cost === best.cost) {
                    best.ways = 2;
                }
            });
        }
        paths.push(best);
    }
    var complete = paths[text.length];
    if (complete.rows.length > 1 && (complete.cost >= 6 || complete.ways > 1)) {
        complete.rows.forEach(function (row) {
            row.warning = row.warning || "Check syllable boundaries; use | to correct";
        });
    }
    return complete.rows;
};
