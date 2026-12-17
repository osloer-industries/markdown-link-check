"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.resetJUnitBatch = resetJUnitBatch;
exports.recordJUnitFileResult = recordJUnitFileResult;
exports.takeJUnitResultsForWrite = takeJUnitResultsForWrite;
let junitResults;
let junitProcessedInputs = 0;
let totalInputs = 0;
function resetJUnitBatch(expectedInputs) {
    junitResults = [];
    junitProcessedInputs = 0;
    totalInputs = expectedInputs;
}
function recordJUnitFileResult(entry) {
    if (!junitResults) {
        junitResults = [];
        junitProcessedInputs = 0;
    }
    junitResults.push(entry);
    junitProcessedInputs += 1;
    return { processed: junitProcessedInputs, total: totalInputs };
}
function takeJUnitResultsForWrite() {
    const batch = junitResults ?? [];
    junitResults = undefined;
    junitProcessedInputs = 0;
    return batch;
}
