#!/usr/bin/env node
/**
 * Generate TypeScript types from JSON Schema
 * Run with: npm run generate:types
 */

import { compile } from 'json-schema-to-typescript';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const schemaPath = path.join(__dirname, '..', 'schemas', 'models.schema.json');
const outputPath = path.join(__dirname, '..', 'types', 'generated', 'models.ts');

async function generateTypes() {
  try {
    const schema = JSON.parse(fs.readFileSync(schemaPath, 'utf-8'));
    const models = schema.definitions || {};
    
    let output = '// THIS FILE IS GENERATED - DO NOT EDIT MANUALLY\n';
    output += '// Generated from schemas/models.schema.json\n\n';
    
    // Create a schema with all definitions at the root level for proper $ref resolution
    const rootSchema = {
      $schema: 'http://json-schema.org/draft-07/schema#',
      definitions: models,
      oneOf: Object.keys(models).map(name => ({ $ref: `#/definitions/${name}` })),
    };
    
    // Compile all types together to avoid duplicates
    const ts = await compile(rootSchema, 'Models', {
      bannerComment: '',
      unreachableDefinitions: true,
      style: {
        singleQuote: false,
        trailingComma: 'es5',
      },
    });
    
    // Extract just the interface definitions from the compiled output
    // Filter out the root "Models" interface that wraps everything
    const lines = ts.split('\n');
    let filteredOutput = '';
    let inRootInterface = false;
    
    for (const line of lines) {
      if (line.includes('export interface Models')) {
        inRootInterface = true;
        continue;
      }
      if (inRootInterface && line === '}') {
        inRootInterface = false;
        continue;
      }
      if (!inRootInterface) {
        filteredOutput += line + '\n';
      }
    }
    
    output += filteredOutput;
    
    // Ensure output directory exists
    fs.mkdirSync(path.dirname(outputPath), { recursive: true });
    fs.writeFileSync(outputPath, output);
    
    console.log(`✅ Generated TypeScript types at ${outputPath}`);
  } catch (error) {
    console.error('❌ Failed to generate TypeScript types:', error);
    process.exit(1);
  }
}

generateTypes();
