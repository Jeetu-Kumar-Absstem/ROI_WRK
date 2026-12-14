import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { findMatchingCompressor, findMatchingFlow } from '../js/flow-matching.js';

const fixturePath = new URL('./fixtures/flow-matching-fixtures.json', import.meta.url);
const fixtures = JSON.parse(await readFile(fixturePath, 'utf8'));

for (const testCase of fixtures.cases) {
    const actual = findMatchingFlow(
        testCase.requiredFlow,
        testCase.purity,
        fixtures.nitrogenFlows,
        testCase.options,
    );
    assert.deepEqual(actual, testCase.expected, testCase.name);
}

for (const testCase of fixtures.compressorCases) {
    const actual = findMatchingCompressor(testCase.requiredAirFlow, fixtures.compressors);
    assert.deepEqual(actual, testCase.expected, `compressor: ${testCase.requiredAirFlow}`);
}

const compressorLimited = findMatchingFlow(40, 95, fixtures.nitrogenFlows, {
    allowMultiUnit: true,
    requireCompressorMatch: true,
    compressorData: fixtures.compressors,
});
assert.deepEqual(compressorLimited, {
    flow: 21,
    airRequirement: 22,
    purity: 95,
    units: 2,
    totalFlow: 42,
    totalAirRequirement: 44,
}, 'compressor-limited multi-unit match');

console.log(`Passed ${fixtures.cases.length + fixtures.compressorCases.length + 1} flow-matching fixture checks.`);
