import process from "node:process";
import {
  createChangelogGenerator,
  createFormatter,
  createGitHubReleaser,
  createNpmPublisher,
  defineConfig,
} from "cngpac";

export default defineConfig({
  package: "package.json",
  repository: {
    owner: "durcno",
    name: "geobyte",
  },
  build: {
    script: "build",
  },
  changelog: {
    generator: createChangelogGenerator({
      githubToken: process.env.GITHUB_TOKEN || "",
    }),
  },
  formatters: [
    createFormatter({
      extensions: ["json"],
      command: "biome format --write",
    }),
  ],
  publishers: [
    createNpmPublisher({
      provenance: true,
    }),
  ],
  releasers: [
    createGitHubReleaser({
      token: process.env.GITHUB_TOKEN || "",
    }),
  ],
});
