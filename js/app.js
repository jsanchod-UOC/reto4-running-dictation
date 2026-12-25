/**
 * Running Dictation - Student Application Controller
 * Handles SPA screen transitions, paragraph card rendering,
 * validation feedback, progress tracking, and reward actions.
 */
(function () {
    "use strict";

    document.addEventListener("DOMContentLoaded", function () {
        const config = window.DICTATION_CONFIG;
        const validator = window.DictationValidator;

        if (!config || !validator) {
            console.error("Missing config.js or validator.js.");
            return;
        }

        // Decode obfuscated values if needed
        const options = config.options || { ignoreCase: true, ignorePunctuation: true, obfuscated: false };
        const isObfuscated = Boolean(options.obfuscated);

        const paragraphs = (config.paragraphs || []).map(function (p) {
            return isObfuscated ? validator.decodeBase64Utf8(p) : p;
        });

        const rewardCode = config.reward && config.reward.code
            ? (isObfuscated ? validator.decodeBase64Utf8(config.reward.code) : config.reward.code)
            : "";
        const rewardUrl = config.reward && config.reward.url ? config.reward.url.trim() : "";

        // Track completion state for each paragraph
        const completedState = new Array(paragraphs.length).fill(false);

        // DOM references
        const headerTitle = document.getElementById("header-title");
        const activityTitle = document.getElementById("activity-title");
        const screenStart = document.getElementById("screen-start");
        const screenActivity = document.getElementById("screen-activity");
        const screenReward = document.getElementById("screen-reward");

        const btnStart = document.getElementById("btn-start");
        const btnRevealReward = document.getElementById("btn-reveal-reward");
        const btnRestart = document.getElementById("btn-restart");
        const btnCopyReward = document.getElementById("btn-copy-reward");

        const progressCounter = document.getElementById("progress-counter");
        const progressTrack = document.getElementById("progress-track");
        const progressFill = document.getElementById("progress-fill");
        const activeRules = document.getElementById("active-rules");
        const rewardHint = document.getElementById("reward-hint");
        const paragraphsContainer = document.getElementById("paragraphs-container");

        const rewardCodeBox = document.getElementById("reward-code-box");
        const rewardCodeText = document.getElementById("reward-code-text");
        const copyRewardFeedback = document.getElementById("copy-reward-feedback");
        const rewardLinkBox = document.getElementById("reward-link-box");
        const rewardExternalLink = document.getElementById("reward-external-link");

        // Populate titles
        const titleText = config.title || "Running Dictation";
        document.title = titleText + " – Running Dictation";
        headerTitle.textContent = titleText;
        activityTitle.textContent = titleText;

        // Display active checking rules
        const ruleNotes = ["Extra spaces are ignored."];
        if (options.ignoreCase) {
            ruleNotes.push("Uppercase/lowercase is ignored.");
        } else {
            ruleNotes.push("Capital letters must match.");
        }
        if (options.ignorePunctuation) {
            ruleNotes.push("Punctuation is ignored.");
        } else {
            ruleNotes.push("Punctuation must match.");
        }
        activeRules.textContent = "Checking rules: " + ruleNotes.join(" ");

        /**
         * Switches visible screen in the SPA.
         * @param {HTMLElement} targetScreen
         */
        function showScreen(targetScreen) {
            screenStart.classList.add("hidden");
            screenActivity.classList.add("hidden");
            screenReward.classList.add("hidden");
            targetScreen.classList.remove("hidden");
            window.scrollTo({ top: 0, behavior: "smooth" });
        }

        /**
         * Updates the global progress counter, bar, and reward button state.
         */
        function updateProgress() {
            const total = paragraphs.length;
            const completed = completedState.filter(Boolean).length;
            const percentage = total === 0 ? 0 : Math.round((completed / total) * 100);

            progressCounter.textContent = completed + "/" + total + " paragraphs completed";
            progressFill.style.width = percentage + "%";
            progressTrack.setAttribute("aria-valuenow", String(percentage));

            const allDone = total > 0 && completed === total;
            btnRevealReward.disabled = !allDone;
            if (allDone) {
                btnRevealReward.textContent = "🎉 Reveal Reward";
                rewardHint.textContent = "Amazing work! All paragraphs are complete. Click below to reveal your reward.";
            } else {
                btnRevealReward.textContent = "🔒 Reveal Reward";
                rewardHint.textContent = "Complete all paragraphs with 100% accuracy to unlock the final reward.";
            }
        }

        /**
         * Renders word-by-word visual feedback below a paragraph textarea.
         * @param {HTMLElement} feedbackContainer
         * @param {Object} result
         */
        function renderFeedback(feedbackContainer, result) {
            feedbackContainer.classList.remove("hidden");
            feedbackContainer.innerHTML = "";

            const summary = document.createElement("p");
            summary.className = "feedback-summary " + (result.isPerfect ? "summary-success" : "summary-error");
            summary.textContent = result.isPerfect
                ? "✓ Spot on! This paragraph is 100% correct and has been locked."
                : "There are still some differences. Check the highlighted words below and try again.";
            feedbackContainer.appendChild(summary);

            const wordsWrapper = document.createElement("div");
            wordsWrapper.className = "feedback-words";

            result.tokens.forEach(function (token) {
                const span = document.createElement("span");
                span.className = "word-token";

                if (token.type === "correct") {
                    span.classList.add("word-correct");
                    span.textContent = "✓ " + token.text;
                    span.setAttribute("aria-label", "Correct word: " + token.text);
                } else if (token.type === "incorrect") {
                    span.classList.add("word-incorrect");
                    span.textContent = "✗ " + token.text;
                    span.setAttribute("aria-label", "Incorrect or extra word: " + token.text);
                } else {
                    span.classList.add("word-missing");
                    span.textContent = "[...]";
                    span.setAttribute("aria-label", "Missing word");
                }

                wordsWrapper.appendChild(span);
            });

            feedbackContainer.appendChild(wordsWrapper);
        }

        /**
         * Builds the interactive paragraph cards on Screen 2.
         */
        function buildParagraphCards() {
            paragraphsContainer.innerHTML = "";

            paragraphs.forEach(function (expectedText, index) {
                const card = document.createElement("article");
                card.className = "card paragraph-card";
                card.id = "paragraph-card-" + index;

                const header = document.createElement("div");
                header.className = "paragraph-header";

                const title = document.createElement("h3");
                title.className = "paragraph-title";
                title.textContent = "Paragraph " + (index + 1);

                const statusPill = document.createElement("span");
                statusPill.className = "status-pill status-pending";
                statusPill.textContent = "Not completed";

                header.appendChild(title);
                header.appendChild(statusPill);

                const label = document.createElement("label");
                label.className = "sr-only";
                label.setAttribute("for", "input-paragraph-" + index);
                label.textContent = "Type paragraph " + (index + 1) + " here";

                const textarea = document.createElement("textarea");
                textarea.id = "input-paragraph-" + index;
                textarea.className = "form-textarea";
                textarea.rows = 3;
                textarea.placeholder = "Type what the Runner dictated for paragraph " + (index + 1) + "...";

                const actions = document.createElement("div");
                actions.className = "paragraph-actions";

                const btnCheck = document.createElement("button");
                btnCheck.type = "button";
                btnCheck.className = "btn btn-primary";
                btnCheck.textContent = "Check";
                btnCheck.setAttribute("aria-label", "Check paragraph " + (index + 1));

                actions.appendChild(btnCheck);

                const feedbackArea = document.createElement("div");
                feedbackArea.className = "feedback-area hidden";
                feedbackArea.setAttribute("role", "alert");
                feedbackArea.setAttribute("aria-live", "polite");

                btnCheck.addEventListener("click", function () {
                    const studentInput = textarea.value;
                    if (!studentInput.trim()) {
                        feedbackArea.classList.remove("hidden");
                        feedbackArea.innerHTML = "<p class=\"feedback-summary summary-error\">Please type some text before checking.</p>";
                        textarea.focus();
                        return;
                    }

                    const result = validator.compareParagraph(expectedText, studentInput, options);
                    renderFeedback(feedbackArea, result);

                    if (result.isPerfect) {
                        completedState[index] = true;
                        textarea.disabled = true;
                        btnCheck.disabled = true;
                        btnCheck.textContent = "✓ Completed";
                        card.classList.add("is-completed");
                        statusPill.className = "status-pill status-complete";
                        statusPill.textContent = "✓ Completed";
                        updateProgress();
                    }
                });

                card.appendChild(header);
                card.appendChild(label);
                card.appendChild(textarea);
                card.appendChild(actions);
                card.appendChild(feedbackArea);
                paragraphsContainer.appendChild(card);
            });

            updateProgress();
        }

        /**
         * Configures the reward screen content.
         */
        function populateRewardScreen() {
            if (rewardCode) {
                rewardCodeText.textContent = rewardCode;
                rewardCodeBox.classList.remove("hidden");
            } else {
                rewardCodeBox.classList.add("hidden");
            }

            if (rewardUrl) {
                rewardExternalLink.href = rewardUrl;
                rewardLinkBox.classList.remove("hidden");
            } else {
                rewardLinkBox.classList.add("hidden");
            }
        }

        /**
         * Copies text to clipboard using a reliable fallback.
         * @param {string} text
         * @param {HTMLElement} feedbackEl
         */
        function copyToClipboard(text, feedbackEl) {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(text).then(function () {
                    feedbackEl.textContent = "✓ Code copied to clipboard!";
                }).catch(function () {
                    fallbackCopy(text, feedbackEl);
                });
            } else {
                fallbackCopy(text, feedbackEl);
            }
        }

        function fallbackCopy(text, feedbackEl) {
            const temp = document.createElement("textarea");
            temp.value = text;
            temp.style.position = "fixed";
            temp.style.opacity = "0";
            document.body.appendChild(temp);
            temp.select();
            try {
                document.execCommand("copy");
                feedbackEl.textContent = "✓ Code copied to clipboard!";
            } catch (err) {
                feedbackEl.textContent = "Could not copy automatically. Please select and copy manually.";
            }
            document.body.removeChild(temp);
        }

        // Event Listeners
        btnStart.addEventListener("click", function () {
            showScreen(screenActivity);
        });

        btnRevealReward.addEventListener("click", function () {
            if (completedState.every(Boolean) && paragraphs.length > 0) {
                populateRewardScreen();
                showScreen(screenReward);
            }
        });

        btnCopyReward.addEventListener("click", function () {
            copyToClipboard(rewardCode, copyRewardFeedback);
        });

        btnRestart.addEventListener("click", function () {
            completedState.fill(false);
            copyRewardFeedback.textContent = "";
            buildParagraphCards();
            showScreen(screenStart);
        });

        // Initial render
        buildParagraphCards();
    });
})();
