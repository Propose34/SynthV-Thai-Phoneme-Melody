"use strict";

exports.thai = function (text) {
    // Duktape does not provide String.prototype.normalize.
    return text.replace(/\u0e4d([\u0e48-\u0e4b]?)\u0e32/g, "$1ำ")
        .replace(/([\u0e48-\u0e4b])([\u0e31\u0e34-\u0e39\u0e47])/g, "$2$1");
};

exports.text = function (text) {
    return exports.thai(String(text).replace(/\r\n?/g, "\n")
        .replace(/[\u200b\u200c\ufeff]/g, " ")
        .replace(/[Ａ-Ｚａ-ｚ]/g, function (letter) {
            return String.fromCharCode(letter.charCodeAt(0) - 0xfee0);
        }));
};
