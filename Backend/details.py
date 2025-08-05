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

@app.route('/node_details', methods=['POST'])
def node_details():
    data = request.get_json()
    node = data.get('node', {})
    if not node:
        return jsonify({'error': 'No node data provided'}), 400
    try:
        prompt = f"""
        You are a helpful historian assistant. Provide more detailed information about the following event node:
        Node data: {node}
        Give a detailed, clear, and informative answer suitable for a student.
        """
        response = model.generate_content(prompt)
        return jsonify({'details': response.text}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

if __name__ == "__main__":
    app.run(debug=True)
