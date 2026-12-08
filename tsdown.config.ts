import process from "node:process";
import { defineConfig } from "tsdown";

export default defineConfig({
  entry: ["src/index.ts"],
  outDir: "dist",
  format: ["esm"],
  target: "es2024",
  platform: "node",
  dts: true,
  banner: '/// <reference types="node" />',
  clean: true,
  sourcemap: process.env.ENV === "development",
});
