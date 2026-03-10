/**
 * Regression tests for the issue-reference regex in issuesbot.js
 *
 * Why \b# fails:
 *   \b is a zero-width assertion that matches between a word character (\w = [a-zA-Z0-9_])
 *   and a non-word character. Since '#' is NOT a word character, \b# can never match
 *   when '#' appears at the beginning of a line (no preceding character at all) or
 *   after a space (also a non-word character). The fix uses (?:^|\s|owner/repo) at the
 *   outer level instead, which correctly anchors '#' in all valid positions.
 */

import test from 'ava';

// The fixed pattern (mirrors issuesbot.js after the fix)
// \b removed from inside the repo capture group
const PATTERN = /(?:^|\s|([a-zA-Z0-9-]+\/[^#/]+))#([1-9]\d*)\b/g;

function freshPattern() {
    return /(?:^|\s|([a-zA-Z0-9-]+\/[^#/]+))#([1-9]\d*)\b/g;
}

test('matches issue number at the beginning of a line', (t) => {
    const p = freshPattern();
    t.true(p.test('#42'), '#42 at line start should match');
});

test('matches issue number after whitespace in a sentence', (t) => {
    const p = freshPattern();
    t.true(p.test('join #42'), '#42 after whitespace should match');
});

test('matches repo-qualified issue reference', (t) => {
    const p = freshPattern();
    t.true(p.test('owner/repo#42'), 'owner/repo#42 should match');
});

test('does NOT match issue number directly after word chars without a slash (e.g. foo#42)', (t) => {
    // "foo#42" is not preceded by ^, \s, or owner/repo pattern — should not match
    const p = freshPattern();
    t.false(p.test('foo#42'), 'foo#42 without space or repo prefix should not match');
});

test('matches multiple issue references in one message', (t) => {
    const p = freshPattern();
    const msg = '#1 and #2 and owner/repo#3';
    const matches = [];
    let m;
    while ((m = p.exec(msg)) !== null) {
        matches.push(m[2]);
    }
    t.deepEqual(matches, ['1', '2', '3']);
});
