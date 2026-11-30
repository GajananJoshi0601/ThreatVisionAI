# run_test.py
import logging
import json
from document_pipeline import process_document

# 1. Setup logging so you can see what's happening
logging.basicConfig(level=logging.INFO)

# 2. Define the path to a test file (PDF, DOCX, or PPTX)
#    Make sure this file actually exists in your folder!
test_file = "Passport.pdf" 

print(f"--- Processing {test_file} ---")

try:
    # 3. Call the function
    output = process_document(test_file)
    
    # 4. Print the result nicely
    print("\n--- FINAL OUTPUT ---")
    print(json.dumps(output, indent=4, default=str))

except FileNotFoundError:
    print(f"Error: The file '{test_file}' was not found.")
except Exception as e:
    print(f"An error occurred: {e}")