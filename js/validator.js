/**
 * Running Dictation Validator
 * Provides UTF-8 safe Base64 decoding, text normalisation,
 * and a word-by-word diff algorithm (LCS-based) for accurate feedback.
 */
window.DictationValidator = (function () {
    "use strict";

    /**
     * Decodes a Base64-encoded UTF-8 string safely.
     * @param {string} base64 - The encoded string.
     * @returns {string} The decoded UTF-8 string.
     */
    function decodeBase64Utf8(base64) {
        if (!base64) {
            return "";
        }
        try {
            const binaryString = window.atob(base64);
            const bytes = new Uint8Array(binaryString.length);
            for (let i = 0; i < binaryString.length; i += 1) {
                bytes[i] = binaryString.charCodeAt(i);
            }
            const decoder = new TextDecoder("utf-8");
            return decoder.decode(bytes);
        } catch (error) {
            console.error("Failed to decode Base64 UTF-8 string:", error);
            return base64;
        }
    }

    /**
     * Normalises a single word according to the configured rules.
     * @param {string} word - Raw word token.
     * @param {Object} options - Sensitivity options.
     * @returns {string} Normalised word for comparison.
     */
    function normaliseWord(word, options) {
        let result = word;
        if (options.ignorePunctuation) {
            // Remove Unicode punctuation and common symbols
            result = result.replace(/[\p{P}\p{S}]+/gu, "");
        }
        if (options.ignoreCase) {
            result = result.toLowerCase();
        }
        return result;
    }

    /**
     * Splits a text block into non-empty word tokens, tolerating extra spaces.
     * @param {string} text - Input text.
     * @returns {string[]} Array of raw words.
     */
    function tokenise(text) {
        if (!text || typeof text !== "string") {
            return [];
        }
        return text.trim().split(/\s+/).filter(Boolean);
    }

    /**
     * Compares student input against the target paragraph word by word
     * using a Longest Common Subsequence (LCS) dynamic programming table.
     *
     * @param {string} expectedText - The correct paragraph text.
     * @param {string} studentText - The text typed by the student.
     * @param {Object} options - { ignoreCase: boolean, ignorePunctuation: boolean }
     * @returns {Object} { isPerfect: boolean, tokens: Array<{ type: string, text: string }> }
     */
    function compareParagraph(expectedText, studentText, options) {
        const opts = {
            ignoreCase: Boolean(options && options.ignoreCase),
            ignorePunctuation: Boolean(options && options.ignorePunctuation)
        };

        const rawExpected = tokenise(expectedText);
        const rawStudent = tokenise(studentText);

        // Prepare normalised arrays, keeping original display text
        const expected = rawExpected
            .map((w) => ({ raw: w, norm: normaliseWord(w, opts) }))
            .filter((item) => item.norm.length > 0 || !opts.ignorePunctuation);

        const student = rawStudent
            .map((w) => ({ raw: w, norm: normaliseWord(w, opts) }))
            .filter((item) => item.norm.length > 0 || !opts.ignorePunctuation);

        const m = expected.length;
        const n = student.length;

        // Build LCS DP table
        const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
        for (let i = m - 1; i >= 0; i -= 1) {
            for (let j = n - 1; j >= 0; j -= 1) {
                if (expected[i].norm === student[j].norm) {
                    dp[i][j] = 1 + dp[i + 1][j + 1];
                } else {
                    dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
                }
            }
        }

        // Backtrack to produce word-by-word diff tokens
        const tokens = [];
        let i = 0;
        let j = 0;
        let hasError = false;

        while (i < m && j < n) {
            if (expected[i].norm === student[j].norm) {
                tokens.push({ type: "correct", text: student[j].raw });
                i += 1;
                j += 1;
            } else if (dp[i + 1][j] >= dp[i][j + 1]) {
                // Word missing from student input
                tokens.push({ type: "missing", text: "[...]" });
                hasError = true;
                i += 1;
            } else {
                // Extra or incorrect word typed by student
                tokens.push({ type: "incorrect", text: student[j].raw });
                hasError = true;
                j += 1;
            }
        }

        // Any remaining expected words are missing
        while (i < m) {
            tokens.push({ type: "missing", text: "[...]" });
            hasError = true;
            i += 1;
        }

        // Any remaining student words are extra/incorrect
        while (j < n) {
            tokens.push({ type: "incorrect", text: student[j].raw });
            hasError = true;
            j += 1;
        }

        return {
            isPerfect: !hasError && m > 0 && n > 0,
            tokens: tokens
        };
    }

    return {
        decodeBase64Utf8: decodeBase64Utf8,
        compareParagraph: compareParagraph
    };
})();
