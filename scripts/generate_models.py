#!/usr/bin/env python3
"""
Generate Python Pydantic models from JSON Schema
Run with: python scripts/generate_models.py
"""

import sys
from pathlib import Path
from datamodel_code_generator.parser.jsonschema import JsonSchemaParser


schema_path = Path(__file__).parent.parent / "schemas" / "models.schema.json"
output_path = Path(__file__).parent.parent / "backend" / "generated_models.py"

try:
    # Ensure output directory exists
    output_path.parent.mkdir(parents=True, exist_ok=True)

    # Initialize the parser
    parser = JsonSchemaParser(
        schema_path,
        target_python_version="3.13",
        collapse_root_models=True,
    )

    # Parse the schema
    code = parser.parse()

    # Common patterns (try in order):
    if not code:
        code = getattr(parser, "code", None)
    if not code:
        code = getattr(parser, "model_code", None)
    if not code:
        # Fallback: some versions provide a dump method
        dump_method = getattr(parser, "dump", None)
        if callable(dump_method):
            code = dump_method()
    if not code:
        raise AttributeError("Unable to retrieve generated code from JsonSchemaParser")

    # There is an issue with datamodel-code-generator creating unwanted root model
    # we clean it manually here.
    code = str(code).replace("class Model(BaseModel):\n    __root__: Any\n\n", "")

    # Write to file with header
    with open(output_path, "w") as output_file:
        output_file.write("# THIS FILE IS GENERATED - DO NOT EDIT MANUALLY\n")
        output_file.write("# Generated from schemas/models.schema.json\n\n")
        output_file.write(code)

    print(f"✅ Generated Python models at {output_path}")

except Exception as e:
    print(f"❌ Failed to generate Python models: {e}", file=sys.stderr)
    import traceback

    traceback.print_exc()
    sys.exit(1)
