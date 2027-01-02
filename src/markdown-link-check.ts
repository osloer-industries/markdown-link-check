#!/usr/bin/env node

import * as fs from 'node:fs';
import { Readable } from 'node:stream';
import { promisify } from 'node:util';
import path from 'node:path';
import type { LinkCheckResult } from 'link-check';

import type { MarkdownLinkCheckOptions, ReporterFn, XmlBuilderNode } from './api-types.js';
import {
    createCommanderProgram,
    createProxyAgent,
    createXmlDocument,
    isReporterName,
    loadMarkdownLinkCheckCallback,
    needleGet,
    readPackageVersion,
    type CommanderState,
} from './cli-require.js';
import { applyLoadedConfigToOptions } from './apply-loaded-config.js';
import { parseLoadedConfigJson, type LoadedConfig } from './parse-loaded-config.js';
import {
    recordJUnitFileResult,
    resetJUnitBatch,
    takeJUnitResultsForWrite,
    type JunitFileResult,
} from './junit-state.js';

type CliReporterOptions = MarkdownLinkCheckOptions;

type StatusLabels = Record<string, string>;
interface ChalkInstance {
    red: (text: string) => string;
    green: (text: string) => string;
    gray: (text: string) => string;
    yellow: (text: string) => string;
    cyan: (text: string) => string;
}

let chalk: ChalkInstance;
const markdownLinkCheck = promisify(loadMarkdownLinkCheckCallback());
const program = createCommanderProgram();

class LinkCheckFailure extends Error {
    constructor(message: string) {
        super(message);
        this.name = 'LinkCheckFailure';
    }
}

function onRemoteStreamError() {
    console.error(chalk.red('\nERROR: Unable to connect! Please provide a valid URL as an argument.'));
    process.exit(1);
}

function onRemoteStreamResponse(response: { statusCode?: number }) {
    if (response.statusCode === 404) {
        console.error(chalk.red('\nERROR: 404 - File not found! Please provide a valid URL as an argument.'));
        process.exit(1);
    }
}

function logDefaultResultLine(result: LinkCheckResult, statusLabels: StatusLabels, opts: CliReporterOptions) {
    if (opts.quiet && result.status !== 'dead') {
        return;
    }
    if (opts.verbose) {
        if (result.err) {
            console.log(
                '  [%s] %s → Status: %s %s',
                statusLabels[result.status],
                result.link,
                result.statusCode,
                result.err
            );
        } else {
            console.log('  [%s] %s → Status: %s', statusLabels[result.status], result.link, result.statusCode);
        }
    } else if (!opts.quiet) {
        console.log('  [%s] %s', statusLabels[result.status], result.link);
    }
}

function logDefaultDeadLinks(
    deadLinks: LinkCheckResult[],
    statusLabels: StatusLabels,
    opts: CliReporterOptions,
    filenameForOutput: string | undefined,
    chalkInstance: ChalkInstance,
) {
    if (!opts.quiet) {
        console.error(
            chalkInstance.red('\n  ERROR: %s dead link%s found!'),
            deadLinks.length,
            deadLinks.length === 1 ? '' : 's'
        );
    } else {
        console.error(
            chalkInstance.red('\n  ERROR: %s dead link%s found in %s !'),
            deadLinks.length,
            deadLinks.length === 1 ? '' : 's',
            filenameForOutput
        );
    }
    deadLinks.forEach(function (result) {
        console.log('  [%s] %s → Status: %s', statusLabels[result.status], result.link, result.statusCode);
    });
}

function junitLinkDetailsText(result: LinkCheckResult) {
    const errLine = result.err ? `\nError: ${result.err}` : '';
    return `Link: ${result.link}\nStatus Code: ${result.statusCode}\nStatus: ${result.status}${errLine}`;
}

function appendJUnitLinkTestcase(testsuite: XmlBuilderNode, result: LinkCheckResult, testSuiteName: string) {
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
    } else if (result.status === 'error') {
        testcase.ele('error', { message, type: 'LinkCheckError' }).txt(junitLinkDetailsText(result));
    } else if (result.status === 'ignored') {
        testcase.ele('skipped', { message: `Link ignored: ${result.link}` });
    }
}

function appendJUnitFileSuite(testsuites: XmlBuilderNode, fileResult: JunitFileResult) {
    const { err: fileErr, results: fileResults, filenameForOutput: fileName } = fileResult;
    const testSuiteName =
        fileName && fileName !== 'stdin' ? path.basename(fileName, '.md') : 'markdown-link-check';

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

function writeAggregatedJUnitReport(opts: CliReporterOptions) {
    const outputFile = opts.junitOutput || 'junit-results.xml';

    const doc = createXmlDocument({ version: '1.0', encoding: 'UTF-8' });
    const testsuites = doc.ele('testsuites', {
        name: 'markdown-link-check',
        time: '0',
    });

    const junitResults = takeJUnitResultsForWrite();
    const totals = junitResults.reduce(
        (
            acc: { tests: number; failures: number; errors: number; skipped: number },
            fileResult: JunitFileResult,
        ) => {
            const suiteTotals = appendJUnitFileSuite(testsuites, fileResult);
            acc.tests += suiteTotals.tests;
            acc.failures += suiteTotals.failures;
            acc.errors += suiteTotals.errors;
            acc.skipped += suiteTotals.skipped;
            return acc;
        },
        { tests: 0, failures: 0, errors: 0, skipped: 0 }
    );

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
    default: async function defaultReporter(
        err: Error | null | undefined,
        results: LinkCheckResult[] | undefined,
        opts: CliReporterOptions,
        filenameForOutput: string | undefined,
    ) {
        const chalkInstance = (await import('chalk')).default;

        const statusLabels: StatusLabels = {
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
    junit: function junitReporter(
        err: Error | null | undefined,
        results: LinkCheckResult[] | undefined,
        opts: CliReporterOptions,
        filenameForOutput: string | undefined,
    ) {
        const { processed, total } = recordJUnitFileResult({
            err,
            results: results ?? [],
            opts,
            filenameForOutput: filenameForOutput || 'stdin',
        });

        if (processed >= total) {
            try {
                writeAggregatedJUnitReport(opts);
            } catch (writeErr: unknown) {
                const message = writeErr instanceof Error ? writeErr.message : String(writeErr);
                console.error(`Error writing JUnit report: ${message}`);
            }
        }
        return Promise.resolve();
    },
} satisfies Record<'default' | 'junit', ReporterFn>;

const defaultReporter: ReporterFn = (err, results, opts, filenameForOutput) =>
    reporters.default(err, results, opts, filenameForOutput);

class Input {
    filenameForOutput: string | undefined;
    stream: Readable;
    opts: CliReporterOptions;

    constructor(filenameForOutput: string | undefined, stream: Readable, opts: CliReporterOptions) {
        this.filenameForOutput = filenameForOutput;
        this.stream = stream;
        this.opts = opts;
    }
}

function commaSeparatedPathsList(value: string) {
    return value.split(',');
}

function commaSeparatedCodesList(value: string) {
    return value.split(',').map(function (item) {
        return Number.parseInt(item, 10);
    });
}

/**
 * Load all files in the rootFolder and all subfolders that end with .md
 */
function loadAllMarkdownFiles(rootFolder = '.') {
    const files: string[] = [];
    fs.readdirSync(rootFolder).forEach((file) => {
        const fullPath = path.join(rootFolder, file);
        if (fs.lstatSync(fullPath).isDirectory()) {
            files.push(...loadAllMarkdownFiles(fullPath));
        } else if (fullPath.endsWith('.md')) {
            files.push(fullPath);
        }
    });
    return files;
}

function commaSeparatedReportersList(value: string) {
    return value.split(',').map((reporterName) => {
        const trimmed = reporterName.trim();
        if (isReporterName(trimmed)) {
            return reporters[trimmed];
        }
        return defaultReporter;
    });
}

function baseUrlForLocalFile(resolved: string) {
    if (process.platform === 'win32') {
        return `file://${path.dirname(resolved).replaceAll('\\', '/')}`;
    }
    return `file://${path.dirname(resolved)}`;
}

function addRemoteUrlInput(inputs: Input[], filenameOrUrl: string) {
    const stream = needleGet(filenameOrUrl, {
        agent: createProxyAgent(),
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
    } catch {
        /* ignore invalid URL for baseUrl extraction */
    }
}

function addLocalPathInputs(inputs: Input[], filenameOrUrl: string, ignore: string[] | undefined) {
    let files: string[] = [];
    if (fs.statSync(filenameOrUrl).isDirectory()) {
        files = loadAllMarkdownFiles(filenameOrUrl);
    } else {
        files = [filenameOrUrl];
    }

    for (const file of files) {
        const resolved = path.resolve(file);
        if (ignore?.some((ignorePath) => resolved.includes(ignorePath))) {
            continue;
        }
        const stream = fs.createReadStream(file);
        inputs.push(new Input(file, stream, { baseUrl: baseUrlForLocalFile(resolved) }));
    }
}

function collectInputsFromArguments(inputs: Input[], filenamesOrUrls: string[], ignore: string[] | undefined) {
    if (!filenamesOrUrls.length) {
        inputs.push(new Input(undefined, process.stdin, {}));
        return;
    }

    for (const filenameOrUrl of filenamesOrUrls) {
        if (/https?:/.test(filenameOrUrl)) {
            addRemoteUrlInput(inputs, filenameOrUrl);
        } else {
            addLocalPathInputs(inputs, filenameOrUrl, ignore);
        }
    }
}

function applyProjectBaseUrl(opts: CliReporterOptions, programState: Pick<CommanderState, 'projectBaseUrl'>) {
    if (programState.projectBaseUrl) {
        opts.projectBaseUrl = `file://${programState.projectBaseUrl}`;
    } else if (process.platform === 'win32') {
        opts.projectBaseUrl = `file:///${process.cwd().replaceAll('\\', '/')}`;
    } else {
        opts.projectBaseUrl = `file://${process.cwd()}`;
    }
}

function applyProgramOptionsToInput(input: Input, programState: CommanderState) {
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

function getInputs(): Input[] {
    const inputs: Input[] = [];

    program
        .version(readPackageVersion())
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
        .action(function (filenamesOrUrls: string[]) {
            collectInputsFromArguments(inputs, filenamesOrUrls, program.opts().ignore);
        })
        .parse(process.argv);

    const programState = program.opts();

    for (const input of inputs) {
        applyProgramOptionsToInput(input, programState);
    }

    return inputs;
}

async function loadConfig(config: string): Promise<LoadedConfig> {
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
                        resolve(parseLoadedConfigJson(configData));
                    });
            } else {
                console.error(chalk.red('\nERROR: Config file not accessible.'));
                process.exit(1);
            }
        });
    });
}

async function readStreamToString(stream: Readable) {
    if (typeof stream[Symbol.asyncIterator] === 'function') {
        let markdown = '';
        for await (const chunk of stream) {
            markdown += chunk.toString();
        }
        return markdown;
    }

    return new Promise<string>((resolve, reject) => {
        const chunks: Buffer[] = [];
        stream.on('data', (chunk) => {
            if (typeof chunk === 'string') {
                chunks.push(Buffer.from(chunk));
            } else {
                chunks.push(chunk);
            }
        });
        stream.on('end', () => resolve(Buffer.concat(chunks).toString()));
        stream.on('error', reject);
    });
}

async function processInput(
    filenameForOutput: string | undefined,
    stream: Readable,
    opts: CliReporterOptions,
) {
    stream.on('error', function (error: NodeJS.ErrnoException) {
        if (error.code === 'ENOENT') {
            console.error(chalk.red('\nERROR: File not found! Please provide a valid filename as an argument.'));
        } else {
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
        applyLoadedConfigToOptions(opts, config, defaultReporter);
    }

    await runMarkdownLinkCheck(filenameForOutput, markdown, opts);
}

async function runMarkdownLinkCheck(
    filenameForOutput: string | undefined,
    markdown: string,
    opts: CliReporterOptions,
) {
    const emptyResults: LinkCheckResult[] = [];
    const [err, results] = await markdownLinkCheck(markdown, opts)
        .then((res: LinkCheckResult[] | undefined) => [null, res ?? emptyResults] as const)
        .catch((checkErr: unknown) => {
            const error = checkErr instanceof Error ? checkErr : new Error(String(checkErr));
            return [error, emptyResults] as const;
        });

    const reportersToRun = opts.reporters ?? [defaultReporter];
    await Promise.allSettled(
        reportersToRun.map((reporter) => reporter(err, results, opts, filenameForOutput))
    );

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

    resetJUnitBatch(inputs.length);

    const isOk = await inputs.reduce(async (okSoFar, input) => {
        let ok = await okSoFar;
        try {
            await processInput(input.filenameForOutput, input.stream, input.opts);
        } catch {
            ok = false;
        }
        return ok;
    }, Promise.resolve(true));

    process.exit(isOk ? 0 : 1);
}

void main();