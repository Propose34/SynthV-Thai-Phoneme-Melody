"use strict";

var initials = Object.create(null);
var finals = Object.create(null);

function assign(table, sound, letters) {
    letters.split("").forEach(function (letter) { table[letter] = sound; });
}

[
    ["k", "ก"], ["kʰ", "ขฃคฅฆ"], ["ŋ", "ง"], ["tɕ", "จ"], ["tɕʰ", "ฉชฌ"],
    ["s", "ซศษส"], ["j", "ญย"], ["d", "ฎด"], ["t", "ฏต"], ["tʰ", "ฐฑฒถทธ"],
    ["n", "ณน"], ["b", "บ"], ["p", "ป"], ["pʰ", "ผพภ"], ["f", "ฝฟ"],
    ["m", "ม"], ["r", "ร"], ["l", "ลฬ"], ["w", "ว"], ["h", "หฮ"], ["ʔ", "อ"]
].forEach(function (pair) { assign(initials, pair[0], pair[1]); });

[
    ["k", "กขฃคฅฆ"], ["t", "จฉชซฌฎฏฐฑฒดตถทธศษส"],
    ["p", "บปผฝพฟภ"], ["ŋ", "ง"], ["n", "ญณนรลฬ"], ["m", "ม"], ["j", "ย"], ["w", "ว"]
].forEach(function (pair) { assign(finals, pair[0], pair[1]); });

var high = "ขฃฉฐถผฝศษสห";
var mid = "กจฎฏดตบปอ";
var clusters = "กร กล กว ขร ขล ขว คร คล คว ตร ปร ปล พร พล ผล ฟร ฟล บร บล ดร ทร".split(" ");
var marks = "่้๊๋";

// Each pattern contains C for the onset and F for a single final letter.
var templates = [
    ["เCียะ", "ia"], ["เCียF", "iaː"], ["เCีย", "iaː"],
    ["เCือะ", "ɯa"], ["เCือF", "ɯaː"], ["เCือ", "ɯaː"],
    ["Cัวะ", "ua"], ["Cัว", "uaː"], ["CวF", "uaː"],
    ["เCอะ", "ɤ"], ["เCอF", "ɤː"], ["เCอ", "ɤː"], ["เCิ็F", "ɤ"], ["เCิF", "ɤː"],
    ["เCาะ", "ɔ"], ["C็อF", "ɔ"], ["CอF", "ɔː"], ["Cอ", "ɔː"],
    ["เCะ", "e"], ["เC็F", "e"], ["เCF", "eː"], ["เC", "eː"],
    ["แCะ", "ɛ"], ["แC็F", "ɛ"], ["แCF", "ɛː"], ["แC", "ɛː"],
    ["โCะ", "o"], ["โCF", "oː"], ["โC", "oː"],
    ["Cะ", "a"], ["CัF", "a"], ["CาF", "aː"], ["Cา", "aː"],
    ["CิF", "i"], ["Cิ", "i"], ["CีF", "iː"], ["Cี", "iː"],
    ["CึF", "ɯ"], ["Cึ", "ɯ"], ["CืF", "ɯː"], ["Cือ", "ɯː"],
    ["CุF", "u"], ["Cุ", "u"], ["CูF", "uː"], ["Cู", "uː"],
    ["Cำ", "a", "m"], ["ใC", "a", "j"], ["ไC", "a", "j"], ["เCา", "a", "w"],
    ["Cัย", "a", "j"], ["CรรF", "a", "", "Review รร pronunciation"],
    ["Cรร", "a", "n", "Review รร pronunciation"], ["CF", "o", "", "Implicit vowel; review"],
    ["C", "a", "", "Implicit vowel; review"]
].map(function (entry) {
    return {
        re: new RegExp("^" + entry[0].replace("C", "([ก-ฮ]{1,2})").replace("F", "([ก-ฮ])") + "$"),
        vowel: entry[1].replace(/ː$/, ""),
        long: /ː$/.test(entry[1]),
        coda: entry[2],
        warning: entry[3]
    };
});

function onsetFor(spelling) {
    var first = spelling.charAt(0);
    var next = spelling.charAt(1);
    if (!initials[first]) { return null; }
    if (!next) { return { sounds: [initials[first]], leader: first }; }
    if (first === "ห" && "งญนมยรลว".indexOf(next) >= 0) {
        return { sounds: [initials[next]], leader: "ห" };
    }
    if (spelling === "อย") { return { sounds: ["j"], leader: "อ", warning: "Review อ นำ" }; }
    if (clusters.indexOf(spelling) < 0) { return null; }
    if (spelling === "ทร") { return { sounds: ["s"], leader: first, warning: "ทร may sound like /s/ or /tʰr/" }; }
    return { sounds: [initials[first], initials[next]], leader: first };
}

function lexicalTone(leader, mark, long, coda) {
    var consonantClass = mid.indexOf(leader) >= 0 ? 0 : high.indexOf(leader) >= 0 ? 1 : 2;
    var dead = /^(p|t|k|ʔ)$/.test(coda) || (!coda && !long);
    if (mark) {
        return [
            ["low", "falling", "high", "rising"],
            ["low", "falling", "high", "rising"],
            ["falling", "high", "high", "rising"]
        ][consonantClass][marks.indexOf(mark)];
    }
    if (!dead) { return ["mid", "rising", "mid"][consonantClass]; }
    return consonantClass === 2 ? (long ? "falling" : "high") : "low";
}

exports.read = function (text) {
    var toneMarks = text.match(/[่้๊๋]/g) || [];
    var stripped = text.replace(/[่้๊๋]/g, "");
    var silent = /[ก-ฮ][ิุ]?์/.test(stripped);
    if (toneMarks.length > 1) { return []; }
    stripped = stripped.replace(/[ก-ฮ][ิุ]?์/g, "");
    var results = [];
    templates.forEach(function (template) {
        var match = template.re.exec(stripped);
        if (!match) { return; }
        var onset = onsetFor(match[1]);
        if (!onset || (match[2] && !finals[match[2]])) { return; }
        var coda = template.coda || finals[match[2]] || "";
        var tone = lexicalTone(onset.leader, toneMarks[0], template.long, coda);
        var warning = template.warning || onset.warning || (silent ? "Check the scope of the silent letters" : "");
        if (toneMarks[0] && marks.indexOf(toneMarks[0]) >= 2 && mid.indexOf(onset.leader) < 0) {
            warning = "Unusual spelling for this tone mark";
        }
        if (!coda && !template.long) { coda = "ʔ"; }
        results.push({
            text: text, onset: onset.sounds, vowel: template.vowel, long: template.long,
            coda: coda, tone: tone, warning: warning
        });
    });
    return results;
};

exports.ipa = function (sound) {
    var tails = { p: "p̚", t: "t̚", k: "k̚", j: "j", w: "w" };
    var tones = { mid: "˧", low: "˨˩", falling: "˥˩", high: "˦˥", rising: "˩˩˦" };
    var nucleus = sound.long && sound.vowel.length > 1 ?
        sound.vowel.charAt(0) + "ː" + sound.vowel.slice(1) : sound.vowel + (sound.long ? "ː" : "");
    return sound.onset.join("") + nucleus + (tails[sound.coda] || sound.coda) + tones[sound.tone];
};
