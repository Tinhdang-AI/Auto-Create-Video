"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ensureDir = ensureDir;
exports.deleteFile = deleteFile;
exports.cleanupDir = cleanupDir;
const fs_1 = __importDefault(require("fs"));
function ensureDir(dir) {
    if (!fs_1.default.existsSync(dir)) {
        fs_1.default.mkdirSync(dir, { recursive: true });
    }
}
function deleteFile(filePath) {
    try {
        if (fs_1.default.existsSync(filePath))
            fs_1.default.unlinkSync(filePath);
    }
    catch (_) { }
}
function cleanupDir(dir) {
    try {
        if (fs_1.default.existsSync(dir))
            fs_1.default.rmSync(dir, { recursive: true, force: true });
    }
    catch (_) { }
}
