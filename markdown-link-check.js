#!/usr/bin/env node
"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const fs = __importStar(require("node:fs"));
const node_util_1 = require("node:util");
const node_path_1 = __importDefault(require("node:path"));
const cli_require_js_1 = require("./cli-require.js");
const apply_loaded_config_js_1 = require("./apply-loaded-config.js");
const parse_loaded_config_js_1 = require("./parse-loaded-config.js");
const junit_state_js_1 = require("./junit-state.js");
let chalk;
const markdownLinkCheck = (0, node_util_1.promisify)((0, cli_require_js_1.loadMarkdownLinkCheckCallback)());
const program = (0, cli_require_js_1.createCommanderProgram)();
class LinkCheckFailure extends Error {
    constructor(message) {
        super(message);
        this.name = 'LinkCheckFailure';
    }
}
function onRemoteStreamError() {
    console.error(chalk.red('\nERROR: Unable to connect! Please provide a valid URL as an argument.'));
    process.exit(1);
}
function onRemoteStreamResponse(response) {
    if (response.statusCode === 404) {
        console.error(chalk.red('\nERROR: 404 - File not found! Please provide a valid URL as an argument.'));
        process.exit(1);
    }
}
function logDefaultResultLine(result, statusLabels, opts) {
    if (opts.quiet && result.status !== 'dead') {
        return;
    }
    if (opts.verbose) {
        if (result.err) {
            console.log('  [%s] %s → Status: %s %s', statusLabels[result.status], result.link, result.statusCode, result.err);
        }
        else {
            console.log('  [%s] %s → Status: %s', statusLabels[result.status], result.link, result.statusCode);
        }
    }
    else if (!opts.quiet) {
        console.log('  [%s] %s', statusLabels[result.status], result.link);
    }
}
function logDefaultDeadLinks(deadLinks, statusLabels, opts, filenameForOutput, chalkInstance) {
    if (!opts.quiet) {
        console.error(chalkInstance.red('\n  ERROR: %s dead link%s found!'), deadLinks.length, deadLinks.length === 1 ? '' : 's');
    }
    else {
        console.error(chalkInstance.red('\n  ERROR: %s dead link%s found in %s !'), deadLinks.length, deadLinks.length === 1 ? '' : 's', filenameForOutput);
    }
    deadLinks.forEach(function (result) {
        console.log('  [%s] %s → Status: %s', statusLabels[result.status], result.link, result.statusCode);
    });
}
function junitLinkDetailsText(result) {
    const errLine = result.err ? `\nError: ${result.err}` : '';
    return `Link: ${result.link}\nStatus Code: ${result.statusCode}\nStatus: ${result.status}${errLine}`;
}
function appendJUnitLinkTestcase(testsuite, result, testSuiteName) {
    const testcase = testsuite.ele('testcase', {
        name: result.link,
        classname: testSuiteName,
        time: '0',
    });
    const testProperties = testcase.ele('properties');
    testProperties.ele('property', { name: 'url', value: result.link });
    testProperties.ele('property', { name: 'status', value: result.status });
    if (result.statusCode !== undefined) {
        testProperties.ele('property', { name: 'statusCode', value: String(result.statusCode) });
    }
    const message = result.err
        ? String(result.err)
        : `${result.link} is ${result.status} (${result.statusCode})`;
    if (result.status === 'dead') {
        testcase.ele('failure', { message, type: 'DeadLink' }).txt(junitLinkDetailsText(result));
    }
    else if (result.status === 'error') {
        testcase.ele('error', { message, type: 'LinkCheckError' }).txt(junitLinkDetailsText(result));
    }
    else if (result.status === 'ignored') {
        testcase.ele('skipped', { message: `Link ignored: ${result.link}` });
    }
}
function appendJUnitFileSuite(testsuites, fileResult) {
    const { err: fileErr, results: fileResults, filenameForOutput: fileName } = fileResult;
    const testSuiteName = fileName && fileName !== 'stdin' ? node_path_1.default.basename(fileName, '.md') : 'markdown-link-check';
    const tests = fileResults.length;
    const failures = fileResults.filter((result) => result.status === 'dead').length;
    const errors = fileResults.filter((result) => result.status === 'error').length;
    const skipped = fileResults.filter((result) => result.status === 'ignored').length;
    const fileProcessingErrors = fileErr ? 1 : 0;
    const testsuite = testsuites.ele('testsuite', {
        name: testSuiteName,
        tests: tests + fileProcessingErrors,
        failures,
        errors: errors + fileProcessingErrors,
        skipped,
        time: '0',
        timestamp: new Date().toISOString(),
    });
    const properties = testsuite.ele('properties');
    if (fileName && fileName !== 'stdin') {
        properties.ele('property', { name: 'file', value: fileName });
    }
    if (fileErr) {
        const errorTest = testsuite.ele('testcase', {
            name: 'markdown-link-check-error',
            classname: testSuiteName,
            time: '0',
        });
        errorTest
            .ele('error', {
            message: fileErr.message || 'Unknown error',
            type: 'ProcessingError',
        })
            .txt(fileErr.stack || fileErr.message || String(fileErr));
    }
    fileResults.forEach((result) => {
        appendJUnitLinkTestcase(testsuite, result, testSuiteName);
    });
    return {
        tests,
        failures,
        errors: errors + fileProcessingErrors,
        skipped,
    };
}
function writeAggregatedJUnitReport(opts) {
    const outputFile = opts.junitOutput || 'junit-results.xml';
    const doc = (0, cli_require_js_1.createXmlDocument)({ version: '1.0', encoding: 'UTF-8' });
    const testsuites = doc.ele('testsuites', {
        name: 'markdown-link-check',
        time: '0',
    });
    const junitResults = (0, junit_state_js_1.takeJUnitResultsForWrite)();
    const totals = junitResults.reduce((acc, fileResult) => {
        const suiteTotals = appendJUnitFileSuite(testsuites, fileResult);
        acc.tests += suiteTotals.tests;
        acc.failures += suiteTotals.failures;
        acc.errors += suiteTotals.errors;
        acc.skipped += suiteTotals.skipped;
        return acc;
    }, { tests: 0, failures: 0, errors: 0, skipped: 0 });
    testsuites.att('tests', String(totals.tests + totals.errors));
    testsuites.att('failures', String(totals.failures));
    testsuites.att('errors', String(totals.errors));
    testsuites.att('skipped', String(totals.skipped));
    const xmlString = doc.end({ prettyPrint: true });
    fs.writeFileSync(outputFile, xmlString, 'utf8');
    if (!opts.quiet) {
        console.log(`JUnit report written to: ${outputFile}`);
    }
}
const reporters = {
    default: async function defaultReporter(err, results, opts, filenameForOutput) {
        const chalkInstance = (await import('chalk')).default;
        const statusLabels = {
            alive: chalkInstance.green('✓'),
            dead: chalkInstance.red('✖'),
            ignored: chalkInstance.gray('/'),
            error: chalkInstance.yellow('⚠'),
        };
        const resultList = results ?? [];
        if (err) {
            console.error(chalkInstance.red('\n  ERROR: something went wrong!'));
            console.error(err.stack);
        }
        if (resultList.length === 0 && !opts.quiet) {
            console.log(chalkInstance.yellow('  No hyperlinks found!'));
        }
        resultList.forEach((result) => {
            logDefaultResultLine(result, statusLabels, opts);
        });
        if (!opts.quiet) {
            console.log('\n  %s link%s checked.', resultList.length, resultList.length === 1 ? '' : 's');
        }
        const deadLinks = resultList.filter((result) => result.status === 'dead');
        if (deadLinks.length > 0) {
            logDefaultDeadLinks(deadLinks, statusLabels, opts, filenameForOutput, chalkInstance);
        }
    },
    junit: function junitReporter(err, results, opts, filenameForOutput) {
        const { processed, total } = (0, junit_state_js_1.recordJUnitFileResult)({
            err,
            results: results ?? [],
            opts,
            filenameForOutput: filenameForOutput || 'stdin',
        });
        if (processed >= total) {
            try {
                writeAggregatedJUnitReport(opts);
            }
            catch (writeErr) {
                const message = writeErr instanceof Error ? writeErr.message : String(writeErr);
                console.error(`Error writing JUnit report: ${message}`);
            }
        }
        return Promise.resolve();
    },
};
const defaultReporter = (err, results, opts, filenameForOutput) => reporters.default(err, results, opts, filenameForOutput);
class Input {
    filenameForOutput;
    stream;
    opts;
    constructor(filenameForOutput, stream, opts) {
        this.filenameForOutput = filenameForOutput;
        this.stream = stream;
        this.opts = opts;
    }
}
function commaSeparatedPathsList(value) {
    return value.split(',');
}
function commaSeparatedCodesList(value) {
    return value.split(',').map(function (item) {
        return Number.parseInt(item, 10);
    });
}
/**
 * Load all files in the rootFolder and all subfolders that end with .md
 */
function loadAllMarkdownFiles(rootFolder = '.') {
    const files = [];
    fs.readdirSync(rootFolder).forEach((file) => {
        const fullPath = node_path_1.default.join(rootFolder, file);
        if (fs.lstatSync(fullPath).isDirectory()) {
            files.push(...loadAllMarkdownFiles(fullPath));
        }
        else if (fullPath.endsWith('.md')) {
            files.push(fullPath);
        }
    });
    return files;
}
function commaSeparatedReportersList(value) {
    return value.split(',').map((reporterName) => {
        const trimmed = reporterName.trim();
        if ((0, cli_require_js_1.isReporterName)(trimmed)) {
            return reporters[trimmed];
        }
        return defaultReporter;
    });
}
function baseUrlForLocalFile(resolved) {
    if (process.platform === 'win32') {
        return `file://${node_path_1.default.dirname(resolved).replaceAll('\\', '/')}`;
    }
    return `file://${node_path_1.default.dirname(resolved)}`;
}
function addRemoteUrlInput(inputs, filenameOrUrl) {
    const stream = (0, cli_require_js_1.needleGet)(filenameOrUrl, {
        agent: (0, cli_require_js_1.createProxyAgent)(),
        use_proxy_from_env_var: false,
    });
    stream.on('error', onRemoteStreamError);
    stream.on('response', onRemoteStreamResponse);
    try {
        const parsed = new URL(filenameOrUrl);
        parsed.search = '';
        parsed.hash = '';
        if (parsed.pathname.includes('/')) {
            parsed.pathname = parsed.pathname.substring(0, parsed.pathname.lastIndexOf('/') + 1);
        }
        inputs.push(new Input(filenameOrUrl, stream, { baseUrl: parsed.toString() }));
    }
    catch {
        /* ignore invalid URL for baseUrl extraction */
    }
}
function addLocalPathInputs(inputs, filenameOrUrl, ignore) {
    let files = [];
    if (fs.statSync(filenameOrUrl).isDirectory()) {
        files = loadAllMarkdownFiles(filenameOrUrl);
    }
    else {
        files = [filenameOrUrl];
    }
    for (const file of files) {
        const resolved = node_path_1.default.resolve(file);
        if (ignore?.some((ignorePath) => resolved.includes(ignorePath))) {
            continue;
        }
        const stream = fs.createReadStream(file);
        inputs.push(new Input(file, stream, { baseUrl: baseUrlForLocalFile(resolved) }));
    }
}
function collectInputsFromArguments(inputs, filenamesOrUrls, ignore) {
    if (!filenamesOrUrls.length) {
        inputs.push(new Input(undefined, process.stdin, {}));
        return;
    }
    for (const filenameOrUrl of filenamesOrUrls) {
        if (/https?:/.test(filenameOrUrl)) {
            addRemoteUrlInput(inputs, filenameOrUrl);
        }
        else {
            addLocalPathInputs(inputs, filenameOrUrl, ignore);
        }
    }
}
function applyProjectBaseUrl(opts, programState) {
    if (programState.projectBaseUrl) {
        opts.projectBaseUrl = `file://${programState.projectBaseUrl}`;
    }
    else if (process.platform === 'win32') {
        opts.projectBaseUrl = `file:///${process.cwd().replaceAll('\\', '/')}`;
    }
    else {
        opts.projectBaseUrl = `file://${process.cwd()}`;
    }
}
function applyProgramOptionsToInput(input, programState) {
    input.opts.showProgressBar = programState.progress === true;
    input.opts.quiet = programState.quiet === true;
    input.opts.verbose = programState.verbose === true;
    input.opts.retryOn429 = programState.retry === true;
    if (programState.alive !== undefined) {
        input.opts.aliveStatusCodes = programState.alive;
    }
    input.opts.reporters = programState.reporters ?? [defaultReporter];
    if (programState.junitOutput !== undefined) {
        input.opts.junitOutput = programState.junitOutput;
    }
    const config = programState.config;
    if (config) {
        input.opts.config = config.trim();
    }
    applyProjectBaseUrl(input.opts, programState);
}
function getInputs() {
    const inputs = [];
    program
        .version((0, cli_require_js_1.readPackageVersion)())
        .option('-p, --progress', 'show progress bar')
        .option('-c, --config [config]', 'apply a config file (JSON), holding e.g. url specific header configuration')
        .option('-q, --quiet', 'displays errors only')
        .option('-v, --verbose', 'displays detailed error information')
        .option('-i, --ignore <paths>', 'ignore input paths including an ignore path', commaSeparatedPathsList)
        .option('-a, --alive <code>', 'comma separated list of HTTP codes to be considered as alive', commaSeparatedCodesList)
        .option('-r, --retry', "retry after the duration indicated in 'retry-after' header when HTTP code is 429")
        .option('--reporters <names>', 'specify reporters to use', commaSeparatedReportersList)
        .option('--projectBaseUrl <url>', 'the URL to use for {{BASEURL}} replacement')
        .option('--junit-output <file>', 'output file for JUnit XML report (only used with junit reporter)')
        .arguments('[filenamesOrDirectorynamesOrUrls...]')
        .action(function (filenamesOrUrls) {
        collectInputsFromArguments(inputs, filenamesOrUrls, program.opts().ignore);
    })
        .parse(process.argv);
    const programState = program.opts();
    for (const input of inputs) {
        applyProgramOptionsToInput(input, programState);
    }
    return inputs;
}
async function loadConfig(config) {
    return new Promise((resolve) => {
        fs.access(config, (fs.constants || fs).R_OK, function (err) {
            if (!err) {
                const configStream = fs.createReadStream(config);
                let configData = '';
                configStream
                    .on('data', function (chunk) {
                    configData += String(chunk);
                })
                    .on('end', function () {
                    resolve((0, parse_loaded_config_js_1.parseLoadedConfigJson)(configData));
                });
            }
            else {
                console.error(chalk.red('\nERROR: Config file not accessible.'));
                process.exit(1);
            }
        });
    });
}
async function readStreamToString(stream) {
    if (typeof stream[Symbol.asyncIterator] === 'function') {
        let markdown = '';
        for await (const chunk of stream) {
            markdown += chunk.toString();
        }
        return markdown;
    }
    return new Promise((resolve, reject) => {
        const chunks = [];
        stream.on('data', (chunk) => {
            if (typeof chunk === 'string') {
                chunks.push(Buffer.from(chunk));
            }
            else {
                chunks.push(chunk);
            }
        });
        stream.on('end', () => resolve(Buffer.concat(chunks).toString()));
        stream.on('error', reject);
    });
}
async function processInput(filenameForOutput, stream, opts) {
    stream.on('error', function (error) {
        if (error.code === 'ENOENT') {
            console.error(chalk.red('\nERROR: File not found! Please provide a valid filename as an argument.'));
        }
        else {
            console.error(chalk.red(String(error)));
        }
        process.exit(1);
    });
    const markdown = await readStreamToString(stream);
    if (!opts.quiet && filenameForOutput) {
        console.log(chalk.cyan('\nFILE: ' + filenameForOutput));
    }
    if (opts.config) {
        const config = await loadConfig(opts.config);
        (0, apply_loaded_config_js_1.applyLoadedConfigToOptions)(opts, config, defaultReporter);
    }
    await runMarkdownLinkCheck(filenameForOutput, markdown, opts);
}
async function runMarkdownLinkCheck(filenameForOutput, markdown, opts) {
    const emptyResults = [];
    const [err, results] = await markdownLinkCheck(markdown, opts)
        .then((res) => [null, res ?? emptyResults])
        .catch((checkErr) => {
        const error = checkErr instanceof Error ? checkErr : new Error(String(checkErr));
        return [error, emptyResults];
    });
    const reportersToRun = opts.reporters ?? [defaultReporter];
    await Promise.allSettled(reportersToRun.map((reporter) => reporter(err, results, opts, filenameForOutput)));
    if (err) {
        throw new LinkCheckFailure('markdown-link-check failed');
    }
    if ((results ?? []).some((result) => result.status === 'dead')) {
        throw new LinkCheckFailure('dead links found');
    }
}
async function main() {
    chalk = (await import('chalk')).default;
    const inputs = getInputs();
    (0, junit_state_js_1.resetJUnitBatch)(inputs.length);
    const isOk = await inputs.reduce(async (okSoFar, input) => {
        let ok = await okSoFar;
        try {
            await processInput(input.filenameForOutput, input.stream, input.opts);
        }
        catch {
            ok = false;
        }
        return ok;
    }, Promise.resolve(true));
    process.exit(isOk ? 0 : 1);
}
void main();
