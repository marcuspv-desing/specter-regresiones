#!/usr/bin/env node
import { principal } from '../src/cli.js';

process.exitCode = await principal(process.argv.slice(2));
