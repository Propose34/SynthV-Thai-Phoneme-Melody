"use strict";

var thai = require("./thai");
var languages = ["cantonese", "japanese", "mandarin", "english"];
var onsets = "k kʰ ŋ tɕ tɕʰ s j d t tʰ n b p pʰ f m r l w h ʔ".split(" ");
var vowels = "a i ɯ u e ɛ o ɔ ɤ ia ɯa ua".split(" ");
var codas = "p t k ŋ n m j w ʔ".split(" ");
var profiles = {
    cantonese: [
        "k|kh|N|ts|tsh|s|j|t|t|th|n|p|p|ph|f|m|l|l|w|h|",
        "a|i|u|u|e|E|o|O|8|i a|u a|u a",
        ":p_}|:t_}|:k_}|:N|:n|:m|:i|:u|"
    ],
    japanese: [
        "k|k|n|ch|ch|s|y|d|t|t|n|b|p|p|f|m|r|r|w|h|",
        "a|i|u|u|e|e|o|o|u|i a|u a|u a",
        "p|t|k|N|N|N|i|u|"
    ],
    mandarin: [
        "k|kh|n|ts\\|ts\\h|s|j|t|t|th|n|p|p|ph|f|m|l|l|w|x|",
        "a|i|u|u|e|e|uo|o|7|i a|u a|u a",
        "|||N|:n||:\\i||"
    ],
    english: [
        "k|k|ng|ch|ch|s|y|d|t|t|n|b|p|p|f|m|r|l|w|hh|",
        "aa|iy|uh|uw|ey|eh|ow|ao|ax|iy aa|uh aa|uw aa",
        "p|t|k|ng|n|m|y|w|q"
    ]
};

var oldInventories = {
    english: "aa ae ah ao aw ax ay b ch d dh dx dr eh er ey f g hh ih iy jh k l m n ng ow oy p q r s sh t th tr uh uw v w y z zh",
    japanese: "a i u e o N cl t d s sh j z ts k kw g gw h b p f ch ry ky py dy ty ny hy my gy by n m r w v y",
    mandarin: "a A o @ e 7 U u i i\\ i` y AU @U ia iA iAU ie iE iU i@U y{ yE ua uA u@ ue uo :\\i r\\` :n N p ph t th k kh ts\\ ts tsh ts` ts`h x f s s` ts\\h s\\ m n l z` w j",
    cantonese: "ts tsh f h s l m n N w j p ph t th k kh kw kwh a 6 E e i I O o u U 9 8 y m= N= :i :u :m :n :N :p_} :t_} :k_}"
};
var renamed = {
    english: {},
    japanese: {},
    mandarin: {
        A: "aa", o: "o/", "@": "e/", e: "ee", "7": "e", U: "o",
        "i\\": "iz", "i`": "ir", y: "v", AU: "ao", "@U": "ou",
        iA: "iaa", iAU: "iao", iE: "iae", iU: "io", "i@U": "iu", "y{": "va",
        yE: "ve", uA: "uaa", "u@": "ue/", ":\\i": "-i", "r\\`": "-r",
        ":n": "-n", N: "ng", p: "b", ph: "p", t: "d", th: "t", k: "g", kh: "k",
        "ts\\": "j", ts: "z", tsh: "c", "ts`": "zh", "ts`h": "ch", x: "h",
        "s`": "sh", "ts\\h": "q", "s\\": "x", "z`": "r", j: "y"
    },
    cantonese: {
        ts: "z", tsh: "c", N: "ng", p: "b", ph: "p", t: "d", th: "t", k: "g",
        kh: "k", kw: "gw", kwh: "kw", a: "aa", "6": "a", E: "ee", i: "ii",
        I: "i", O: "oo", u: "uu", U: "u", "9": "oe", "8": "eo", y: "yu",
        "m=": "mm", "N=": "nng", ":i": "-i", ":u": "-u", ":m": "-m", ":n": "-n",
        ":N": "-ng", ":p_}": "-p", ":t_}": "-t", ":k_}": "-k"
    }
};

function translate(language, phone, modern) {
    return (modern && renamed[language][phone]) || phone;
}

exports.languages = languages;
exports.inventory = function (language, modern) {
    if (languages.indexOf(language) < 0) { return []; }
    var phones = oldInventories[language].split(" ").map(function (phone) {
        return translate(language, phone, modern);
    });
    if (modern && language === "japanese") { return phones.concat(["-i", "-u", "-N"]); }
    if (modern && language === "cantonese") { phones.push("-y"); }
    if (modern && language === "english") { phones.push("ll"); }
    return phones;
};

exports.validate = function (language, phonemes, modern) {
    var valid = exports.inventory(language, modern);
    var tokens = String(phonemes).trim().split(/\s+/);
    if (!tokens[0] || tokens.some(function (phone) { return valid.indexOf(phone) < 0; })) {
        throw new Error("Invalid " + language + " phonemes / โฟนีมไม่ถูกต้อง: " + phonemes);
    }
    return tokens.join(" ");
};

exports.candidates = function (sound, modern) {
    if (!sound.vowel) { return []; }
    var ranked = [];
    languages.forEach(function (language, order) {
        var profile = profiles[language].map(function (column) { return column.split("|"); });
        var onset = sound.onset.map(function (phone) { return profile[0][onsets.indexOf(phone)]; });
        var vowel = profile[1][vowels.indexOf(sound.vowel)];
        var coda = profile[2][codas.indexOf(sound.coda)] || "";
        var score = order * 0.1;
        var notes = [];
        if (sound.coda && !coda && sound.coda !== "ʔ") { return; }
        if (sound.coda === "ʔ" && !coda) { score += 0.8; notes.push("glottal closure omitted"); }
        if (sound.onset.length > 1 && language !== "english") { score += 0.8; notes.push("cluster may need timing edits"); }
        if (language === "english") {
            var diphthongs = { j: { a: "ay", "ɔ": "oy" }, w: { a: "aw" } };
            if (diphthongs[sound.coda] && diphthongs[sound.coda][sound.vowel]) {
                vowel = diphthongs[sound.coda][sound.vowel]; coda = "";
            }
            score += /^(a|e|o|ɯ)$/.test(sound.vowel) ? 2 : 0.5;
            if (/[ptk]/.test(sound.coda)) { score += 1; notes.push("check stop release"); }
        }
        if (language === "japanese") {
            score += sound.coda && sound.coda !== "ʔ" ? 3 : 0;
            score += /^(a|i|ɯ|e|o)$/.test(sound.vowel) ? -0.45 : 2;
            if (/[ptk]/.test(sound.coda)) { notes.push("check stop release"); }
        }
        if (language === "mandarin") { score += sound.vowel === "ɤ" ? -1.5 : 0.9; }
        if (language === "cantonese") {
            if (sound.vowel === "a" && !sound.long && sound.coda && sound.coda !== "ʔ") { vowel = "6"; }
            if (/[bdrl]/.test(sound.onset.join(""))) { score += sound.onset.indexOf("l") >= 0 ? 0 : 1; }
            if (/^(ɯ|ɤ|ɯa)$/.test(sound.vowel)) { score += 2; }
        }
        if (sound.vowel.length > 1) { notes.push("diphthong timing may need adjustment"); }
        var phones = onset.concat(vowel.split(" "), [coda]).filter(Boolean).map(function (phone) {
            return translate(language, phone, modern);
        });
        if (modern && language === "cantonese" && sound.coda === "j" && /^(O|u|8)$/.test(vowel)) {
            phones[phones.length - 1] = "-y";
        }
        if (modern && language === "japanese") {
            var japaneseCoda = { j: "-i", w: "-u", "ŋ": "-N", n: "-N", m: "-N" };
            if (japaneseCoda[sound.coda]) { phones[phones.length - 1] = japaneseCoda[sound.coda]; }
        }
        ranked.push({
            language: language, phonemes: exports.validate(language, phones.join(" "), modern),
            score: score, notes: notes.join(", ")
        });
    });
    return ranked.sort(function (a, b) { return a.score - b.score; });
};

var toneHints = {
    mid: "level / สามัญ", low: "low / เอก", falling: "high to low / โท",
    high: "higher or slightly rising / ตรี", rising: "low to high / จัตวา"
};

exports.row = function (sound, modern, language) {
    var candidates = exports.candidates(sound, modern);
    if (sound.custom) {
        var override = sound.custom;
        var translated = override.phonemes.split(" ").map(function (phone) {
            return translate(override.language, phone, modern);
        }).join(" ");
        candidates.unshift({
            language: override.language, phonemes: exports.validate(override.language, translated, modern),
            notes: "Custom dictionary"
        });
    }
    var chosen = candidates.filter(function (candidate) { return !language || candidate.language === language; })[0];
    return {
        text: sound.text, thai: true, ipa: sound.vowel ? thai.ipa(sound) : "",
        tone: sound.tone, toneHint: toneHints[sound.tone] || "",
        language: chosen ? chosen.language : language || "",
        phonemes: chosen ? chosen.phonemes : "",
        alternatives: candidates,
        warning: sound.warning || (!chosen ? "No candidate for this language; enter phonemes" : "")
    };
};

exports.toLegacy = function (language, phonemes, modern) {
    var old = exports.inventory(language, false);
    return exports.validate(language, phonemes, modern).split(" ").map(function (phone) {
        var equivalents = { "-i": "i", "-u": "u", "-N": "N" };
        if (modern && language === "japanese" && equivalents[phone]) { return equivalents[phone]; }
        if (modern && language === "english" && phone === "ll") { return "l"; }
        if (modern && language === "cantonese" && phone === "-y") { return ":i"; }
        return old.filter(function (token) { return translate(language, token, modern) === phone; })[0];
    }).join(" ");
};
