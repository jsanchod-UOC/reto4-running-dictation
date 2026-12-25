/**
 * Running Dictation - Teacher Panel Controller
 * Generates a ready-to-use js/config.js file with optional UTF-8 Base64 obfuscation.
 */
(function () {
    "use strict";

    document.addEventListener("DOMContentLoaded", function () {
        const form = document.getElementById("admin-form");
        const inputTitle = document.getElementById("input-title");
        const inputText = document.getElementById("input-text");
        const paragraphPreview = document.getElementById("paragraph-count-preview");
        const optIgnoreCase = document.getElementById("opt-ignore-case");
        const optIgnorePunctuation = document.getElementById("opt-ignore-punctuation");
        const optObfuscateBase64 = document.getElementById("opt-obfuscate-base64");

        const optTimerEnabled = document.getElementById("opt-timer-enabled");
        const inputTimerHours = document.getElementById("input-timer-hours");
        const inputTimerMinutes = document.getElementById("input-timer-minutes");
        const inputTimerSeconds = document.getElementById("input-timer-seconds");
        const inputMaxAttempts = document.getElementById("input-max-attempts");

        const inputRewardCode = document.getElementById("input-reward-code");
        const inputRewardUrl = document.getElementById("input-reward-url");
        const adminError = document.getElementById("admin-error");
        const btnLoadExample = document.getElementById("btn-load-example");

        const outputSection = document.getElementById("output-section");
        const generatedCodeEl = document.getElementById("generated-code");
        const btnCopyConfig = document.getElementById("btn-copy-config");
        const btnDownloadConfig = document.getElementById("btn-download-config");
        const copyConfigFeedback = document.getElementById("copy-config-feedback");

        let latestGeneratedCode = "";

        /**
         * Encodes a UTF-8 string into Base64 safely.
         * @param {string} str
         * @returns {string}
         */
        function encodeBase64Utf8(str) {
            const encoder = new TextEncoder();
            const bytes = encoder.encode(str);
            let binary = "";
            for (let i = 0; i < bytes.length; i += 1) {
                binary += String.fromCharCode(bytes[i]);
            }
            return window.btoa(binary);
        }

        /**
         * Decodes a Base64 UTF-8 string safely.
         * @param {string} base64
         * @returns {string}
         */
        function decodeBase64Utf8(base64) {
            try {
                const binary = window.atob(base64);
                const bytes = new Uint8Array(binary.length);
                for (let i = 0; i < binary.length; i += 1) {
                    bytes[i] = binary.charCodeAt(i);
                }
                return new TextDecoder("utf-8").decode(bytes);
            } catch (e) {
                return base64;
            }
        }

        /**
         * Safely decodes a numeric setting that may be Base64-encoded.
         * @param {number|string} value
         * @param {boolean} isObf
         * @returns {number}
         */
        function decodeNumberSetting(value, isObf) {
            if (value === undefined || value === null || value === "") {
                return 0;
            }
            const raw = isObf && typeof value === "string" ? decodeBase64Utf8(value) : value;
            const num = parseInt(raw, 10);
            return Number.isNaN(num) || num < 0 ? 0 : num;
        }

        /**
         * Toggles the disabled state of the timer duration inputs.
         */
        function updateTimerInputsState() {
            const enabled = optTimerEnabled.checked;
            inputTimerHours.disabled = !enabled;
            inputTimerMinutes.disabled = !enabled;
            inputTimerSeconds.disabled = !enabled;
        }

        /**
         * Splits raw dictation text into paragraphs separated by line breaks.
         * @param {string} rawText
         * @returns {string[]}
         */
        function parseParagraphs(rawText) {
            if (!rawText) {
                return [];
            }
            return rawText
                .split(/\r?\n+/)
                .map(function (line) { return line.trim(); })
                .filter(Boolean);
        }

        /**
         * Updates the live paragraph counter badge.
         */
        function updateParagraphPreview() {
            const count = parseParagraphs(inputText.value).length;
            paragraphPreview.textContent = count === 1
                ? "1 paragraph detected"
                : count + " paragraphs detected";
        }

        /**
         * Builds the formatted js/config.js file content.
         * @param {Object} data
         * @returns {string}
         */
        function buildConfigCode(data) {
            const timerHours = Math.max(0, data.timerHours);
            const timerMinutes = Math.max(0, Math.min(59, data.timerMinutes));
            const timerSeconds = Math.max(0, Math.min(59, data.timerSeconds));
            const maxAttempts = Math.max(0, data.maxAttempts);

            const configObj = {
                title: data.title,
                options: {
                    ignoreCase: data.ignoreCase,
                    ignorePunctuation: data.ignorePunctuation,
                    obfuscated: data.obfuscated
                },
                timer: {
                    enabled: data.timerEnabled,
                    hours: data.obfuscated ? encodeBase64Utf8(String(timerHours)) : timerHours,
                    minutes: data.obfuscated ? encodeBase64Utf8(String(timerMinutes)) : timerMinutes,
                    seconds: data.obfuscated ? encodeBase64Utf8(String(timerSeconds)) : timerSeconds
                },
                maxAttempts: data.obfuscated ? encodeBase64Utf8(String(maxAttempts)) : maxAttempts,
                paragraphs: data.obfuscated
                    ? data.paragraphs.map(encodeBase64Utf8)
                    : data.paragraphs,
                reward: {
                    code: data.rewardCode
                        ? (data.obfuscated ? encodeBase64Utf8(data.rewardCode) : data.rewardCode)
                        : "",
                    url: data.rewardUrl
                }
            };

            return [
                "/**",
                " * Running Dictation Configuration",
                " * Generated via admin.html",
                " */",
                "window.DICTATION_CONFIG = " + JSON.stringify(configObj, null, 4) + ";"
            ].join("\n");
        }

        /**
         * Shows an error message in the admin form.
         * @param {string} message
         */
        function showError(message) {
            adminError.textContent = message;
            adminError.classList.remove("hidden");
        }

        function clearError() {
            adminError.textContent = "";
            adminError.classList.add("hidden");
        }

        // Event Listeners
        inputText.addEventListener("input", updateParagraphPreview);
        optTimerEnabled.addEventListener("change", updateTimerInputsState);

        btnLoadExample.addEventListener("click", function () {
            const cfg = window.DICTATION_CONFIG;
            if (!cfg) {
                showError("No existing js/config.js was found to load.");
                return;
            }
            clearError();
            const isObf = Boolean(cfg.options && cfg.options.obfuscated);
            inputTitle.value = cfg.title || "";
            optIgnoreCase.checked = cfg.options ? Boolean(cfg.options.ignoreCase) : true;
            optIgnorePunctuation.checked = cfg.options ? Boolean(cfg.options.ignorePunctuation) : true;
            optObfuscateBase64.checked = isObf;

            const timerCfg = cfg.timer || {};
            optTimerEnabled.checked = Boolean(timerCfg.enabled);
            inputTimerHours.value = decodeNumberSetting(timerCfg.hours, isObf);
            inputTimerMinutes.value = decodeNumberSetting(timerCfg.minutes, isObf);
            inputTimerSeconds.value = decodeNumberSetting(timerCfg.seconds, isObf);
            updateTimerInputsState();

            inputMaxAttempts.value = decodeNumberSetting(cfg.maxAttempts, isObf);

            const loadedParagraphs = (cfg.paragraphs || []).map(function (p) {
                return isObf ? decodeBase64Utf8(p) : p;
            });
            inputText.value = loadedParagraphs.join("\n\n");

            const rawCode = cfg.reward && cfg.reward.code ? cfg.reward.code : "";
            inputRewardCode.value = rawCode ? (isObf ? decodeBase64Utf8(rawCode) : rawCode) : "";
            inputRewardUrl.value = cfg.reward && cfg.reward.url ? cfg.reward.url : "";

            updateParagraphPreview();
        });

        form.addEventListener("submit", function (event) {
            event.preventDefault();
            clearError();
            copyConfigFeedback.textContent = "";

            const title = inputTitle.value.trim();
            const paragraphs = parseParagraphs(inputText.value);
            const rewardUrl = inputRewardUrl.value.trim();

            const timerEnabled = optTimerEnabled.checked;
            const timerHours = parseInt(inputTimerHours.value, 10) || 0;
            const timerMinutes = parseInt(inputTimerMinutes.value, 10) || 0;
            const timerSeconds = parseInt(inputTimerSeconds.value, 10) || 0;
            const totalTimerSeconds = (timerHours * 3600) + (timerMinutes * 60) + timerSeconds;

            const rawMaxAttempts = inputMaxAttempts.value.trim();
            const maxAttempts = rawMaxAttempts === "" ? 0 : (parseInt(rawMaxAttempts, 10) || 0);

            if (!title) {
                showError("Please enter an activity title.");
                inputTitle.focus();
                return;
            }

            if (paragraphs.length === 0) {
                showError("Please enter at least one paragraph of dictation text.");
                inputText.focus();
                return;
            }

            if (timerEnabled && totalTimerSeconds <= 0) {
                showError("Please set a countdown duration greater than 00:00:00, or disable the timer.");
                inputTimerMinutes.focus();
                return;
            }

            if (rewardUrl && !/^https?:\/\//i.test(rewardUrl)) {
                showError("The external URL should begin with http:// or https://");
                inputRewardUrl.focus();
                return;
            }

            latestGeneratedCode = buildConfigCode({
                title: title,
                paragraphs: paragraphs,
                ignoreCase: optIgnoreCase.checked,
                ignorePunctuation: optIgnorePunctuation.checked,
                obfuscated: optObfuscateBase64.checked,
                timerEnabled: timerEnabled,
                timerHours: timerHours,
                timerMinutes: timerMinutes,
                timerSeconds: timerSeconds,
                maxAttempts: maxAttempts,
                rewardCode: inputRewardCode.value.trim(),
                rewardUrl: rewardUrl
            });

            generatedCodeEl.textContent = latestGeneratedCode;
            outputSection.classList.remove("hidden");
            outputSection.scrollIntoView({ behavior: "smooth" });
        });

        btnCopyConfig.addEventListener("click", function () {
            if (!latestGeneratedCode) {
                return;
            }
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(latestGeneratedCode).then(function () {
                    copyConfigFeedback.textContent = "✓ Configuration code copied to clipboard!";
                }).catch(function () {
                    fallbackCopy(latestGeneratedCode);
                });
            } else {
                fallbackCopy(latestGeneratedCode);
            }
        });

        function fallbackCopy(text) {
            const temp = document.createElement("textarea");
            temp.value = text;
            temp.style.position = "fixed";
            temp.style.opacity = "0";
            document.body.appendChild(temp);
            temp.select();
            try {
                document.execCommand("copy");
                copyConfigFeedback.textContent = "✓ Configuration code copied to clipboard!";
            } catch (err) {
                copyConfigFeedback.textContent = "Could not copy automatically. Please select and copy the code manually.";
            }
            document.body.removeChild(temp);
        }

        btnDownloadConfig.addEventListener("click", function () {
            if (!latestGeneratedCode) {
                return;
            }
            const blob = new Blob([latestGeneratedCode], { type: "application/javascript;charset=utf-8" });
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.download = "config.js";
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
        });

        updateTimerInputsState();
        updateParagraphPreview();
    });
})();