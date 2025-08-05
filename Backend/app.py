from flask import Flask, request, jsonify
from flask_cors import CORS
import google.generativeai as genai
import os
from dotenv import load_dotenv

load_dotenv()

app = Flask(__name__)
CORS(app)

GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY")
if not GEMINI_API_KEY:
    raise EnvironmentError("GEMINI_API_KEY not set in environment or .env file")

genai.configure(api_key=GEMINI_API_KEY)
model = genai.GenerativeModel('gemini-2.0-flash')

@app.route('/ask_doubt', methods=['POST'])
def ask_doubt():
    data = request.get_json()
    doubt = data.get('doubt', '').strip()
    context = data.get('context', '').strip()
    if not doubt:
        return jsonify({'error': 'No doubt provided'}), 400
    try:
        prompt = f"""
        You are a helpful historian assistant. Answer the user's doubt about the following event:
        Event context: {context}
        Doubt: {doubt}
        Give a concise, clear answer.
        """
        response = model.generate_content(prompt)
        return jsonify({'answer': response.text}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

if __name__ == "__main__":
    app.run(debug=True)
