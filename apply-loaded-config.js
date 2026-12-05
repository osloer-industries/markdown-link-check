"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.applyLoadedConfigToOptions = applyLoadedConfigToOptions;
function applyLoadedConfigToOptions(opts, config, defaultReporter) {
    if (config.ignorePatterns !== undefined) {
        opts.ignorePatterns = config.ignorePatterns;
    }
    if (config.replacementPatterns !== undefined) {
        opts.replacementPatterns = config.replacementPatterns;
    }
    if (config.httpHeaders !== undefined) {
        opts.httpHeaders = config.httpHeaders;
    }
    if (config.timeout !== undefined) {
        opts.timeout = config.timeout;
    }
    if (config.ignoreDisable !== undefined) {
        opts.ignoreDisable = config.ignoreDisable;
    }
    if (config.retryOn429 !== undefined) {
        opts.retryOn429 = config.retryOn429;
    }
    if (config.retryCount !== undefined) {
        opts.retryCount = config.retryCount;
    }
    if (config.fallbackRetryDelay !== undefined) {
        opts.fallbackRetryDelay = config.fallbackRetryDelay;
    }
    if (config.aliveStatusCodes !== undefined) {
        opts.aliveStatusCodes = config.aliveStatusCodes;
    }
    if (opts.reporters === undefined) {
        opts.reporters = [defaultReporter];
    }
}
