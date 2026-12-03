import google.generativeai as genai
import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

api_key = os.getenv("GEMINI_API_KEY")
if not api_key:
    print("❌ Error: GEMINI_API_KEY not found in environment variables.")
    exit(1)

print(f"✅ Found API Key: {api_key[:5]}...{api_key[-5:]}")

try:
    genai.configure(api_key=api_key)
    print("\n🔍 Listing available Gemini models...")
    found_any = False
    for m in genai.list_models():
        found_any = True
        print(f" - {m.name}")
        if 'generateContent' in m.supported_generation_methods:
            print(f"   ✅ Supports content generation")
            
    if not found_any:
        print("\n⚠️ No models found! Your API key might not have access to any models.")
    else:
        print("\n✅ Listing complete.")
        
    print("\n🧪 Testing generation with 'gemini-1.5-flash'...")
    try:
        model = genai.GenerativeModel('gemini-1.5-flash')
        response = model.generate_content("Hello, can you hear me?")
        print(f"✅ Success! Response: {response.text}")
    except Exception as e:
        print(f"❌ Failed 'gemini-1.5-flash': {e}")
        
        print("\n🧪 Testing generation with 'gemini-pro'...")
        try:
            model = genai.GenerativeModel('gemini-pro')
            response = model.generate_content("Hello, can you hear me?")
            print(f"✅ Success! Response: {response.text}")
        except Exception as e:
            print(f"❌ Failed 'gemini-pro': {e}")

except Exception as e:
    print(f"\n❌ Critical Error: {e}")
