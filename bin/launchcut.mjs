#!/usr/bin/env node
// LaunchCut command line: runs the TypeScript sources through tsx, in this process (so the MCP
// server keeps its stdin/stdout).
import { register } from "tsx/esm/api";

register();
await import("../agent/cli.ts");
