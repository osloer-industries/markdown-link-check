"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createCommanderProgram = createCommanderProgram;
exports.loadMarkdownLinkCheckCallback = loadMarkdownLinkCheckCallback;
exports.needleGet = needleGet;
exports.createProxyAgent = createProxyAgent;
exports.createXmlDocument = createXmlDocument;
exports.readPackageVersion = readPackageVersion;
exports.isReporterName = isReporterName;
const node_module_1 = require("node:module");
const node_fs_1 = require("node:fs");
const node_path_1 = require("node:path");
const node_stream_1 = require("node:stream");
const moduleRequire = (0, node_module_1.createRequire)(__filename);
function isRecord(value) {
    return typeof value === "object" && value !== null;
}
function isCommandConstructor(value) {
    return typeof value === "function";
}
function isProxyAgentConstructor(value) {
    return typeof value === "function";
}
function isMarkdownLinkCheckFn(value) {
    return typeof value === "function";
}
function isNeedleModule(value) {
    return isRecord(value) && typeof value.get === "function";
}
function isXmlBuilderNode(value) {
    return (isRecord(value) &&
        typeof value.ele === "function" &&
        typeof value.att === "function" &&
        typeof value.end === "function");
}
function createCommanderProgram() {
    const mod = moduleRequire("commander");
    if (!isRecord(mod)) {
        throw new Error("commander module export is invalid");
    }
    const CommandCandidate = mod.Command;
    if (!isCommandConstructor(CommandCandidate)) {
        throw new Error("commander module is missing Command export");
    }
    return new CommandCandidate();
}
function loadMarkdownLinkCheckCallback() {
    const loaded = moduleRequire("./index.js");
    if (!isMarkdownLinkCheckFn(loaded)) {
        throw new Error("library entry export is invalid");
    }
    return loaded;
}
function needleGet(url, options) {
    const loaded = moduleRequire("needle");
    if (!isNeedleModule(loaded)) {
        throw new Error("needle module export is invalid");
    }
    const stream = loaded.get(url, options);
    if (!(stream instanceof node_stream_1.Readable)) {
        throw new TypeError("needle.get did not return a readable stream");
    }
    return stream;
}
function createProxyAgent(options) {
    const loaded = moduleRequire("proxy-agent");
    if (!isRecord(loaded)) {
        throw new Error("proxy-agent module export is invalid");
    }
    const ProxyAgentCtor = loaded.ProxyAgent;
    if (!isProxyAgentConstructor(ProxyAgentCtor)) {
        throw new Error("proxy-agent module is missing ProxyAgent export");
    }
    return new ProxyAgentCtor(options);
}
function createXmlDocument(spec) {
    const loaded = moduleRequire("xmlbuilder2");
    if (!isRecord(loaded) || typeof loaded.create !== "function") {
        throw new Error("xmlbuilder2 module export is invalid");
    }
    const doc = loaded.create(spec);
    if (!isXmlBuilderNode(doc)) {
        throw new Error("xmlbuilder2 create() returned unexpected value");
    }
    return doc;
}
function resolvePackageJsonPath() {
    let dir = __dirname;
    for (;;) {
        const candidate = (0, node_path_1.join)(dir, "package.json");
        if ((0, node_fs_1.existsSync)(candidate)) {
            return candidate;
        }
        const parent = (0, node_path_1.dirname)(dir);
        if (parent === dir) {
            throw new Error("package.json not found");
        }
        dir = parent;
    }
}
function readPackageVersion() {
    const parsed = JSON.parse((0, node_fs_1.readFileSync)(resolvePackageJsonPath(), "utf8"));
    if (!isRecord(parsed) || typeof parsed.version !== "string") {
        throw new Error("package.json version is missing");
    }
    return parsed.version;
}
function isReporterName(name) {
    return name === "default" || name === "junit";
}
