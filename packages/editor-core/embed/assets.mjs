#!/usr/bin/env node
import { cp } from 'node:fs/promises';

await cp(new URL('./static/', import.meta.url), process.argv[2] ?? 'static/colorwhirl', { recursive: true });
