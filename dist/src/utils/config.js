"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CONFIG = void 0;
const path_1 = __importDefault(require("path"));
exports.CONFIG = {
    width: 1080,
    height: 1920,
    fps: 24,
    outputDir: path_1.default.resolve('./output'),
    tempDir: path_1.default.resolve('./temp'),
    ttsVoice: 'vi-VN-NamMinhNeural',
    ttsRate: '+12%',
    bgMusicVolume: 0.12,
};
