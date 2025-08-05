from flask import Flask, request, jsonify, render_template
import sympy as sp
import numpy as np
import base64
import tempfile
from manim import Scene, Axes, Text, Create, Write, config, tempconfig, DOWN, BLUE, GREEN, RED, YELLOW
import google.generativeai as genai
from dotenv import load_dotenv
import os
import re
from flask_cors import CORS
import pdfplumber
from werkzeug.utils import secure_filename
from flask_socketio import SocketIO, emit

# Load environment variables from .env
load_dotenv()

# Global query history list
query_history = []

# Initialize Flask app once
app = Flask(__name__)
CORS(app)

# Initialize SocketIO after Flask app
socketio = SocketIO(app, cors_allowed_origins="*")

# Get API key from environment
GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY")

if not GEMINI_API_KEY:
    raise EnvironmentError("GEMINI_API_KEY not set in environment or .env file")

try:
    genai.configure(api_key=GEMINI_API_KEY)
    model = genai.GenerativeModel('gemini-2.0-flash')
    print("✅ Gemini model initialized.")
except Exception as e:
    print("❌ Failed to initialize Gemini:", e)
    raise

@app.route('/query', methods=['POST'])
def query_gemini():
    data = request.get_json()
    query = data.get('query', '').strip()

    if not query:
        return jsonify({'error': 'No query provided'}), 400

    try:
        prompt = f"""
        Generate a mind map for this topic as plain text with nodes and edges described in a readable format. Example:
        Nodes:
        1. Root node (Category: root, Description: Description of root node, Date: 2025-01-01, Location: Location A, People: Person A)
        2. Child node (Category: child, Description: Description of child node, Date: 2025-01-02, Location: Location B, People: Person B)

        Edges:
        1 -> 2

        Topic: {query}
        Provide only plain text without any JSON or additional explanation.
        """

        response = model.generate_content(prompt)

        # Log the raw response for debugging
        print("Raw response from Gemini API:", response.text)

        # Remove duplicate edges from the response
        unique_edges = set()
        edges = []
        for line in response.text.splitlines():
            if '->' in line:
                if line not in unique_edges:
                    unique_edges.add(line)
                    edges.append(line)

        # Reconstruct the response with unique edges
        nodes_section, edges_section = response.text.split('Edges:')
        unique_response = f"{nodes_section.strip()}\nEdges:\n" + "\n".join(edges)

        # Log the cleaned response for debugging
        print("Cleaned response from Gemini API:", unique_response)

        return unique_response.strip(), 200, {'Content-Type': 'text/plain'}

    except Exception as e:
        print("❌ Error occurred:", e)  # Debug print
        return jsonify({'error': str(e)}), 500


@app.route('/math_query', methods=['POST'])
def math_query_gemini():
    data = request.get_json()
    query = data.get('query', '')
    if not query:
        return jsonify({'error': 'No query provided'}), 400
    try:
        query_history.append(query)
        prompt = f"Give a brief and child-friendly explanation of: {query}. Keep it under 10 lines."
        response = model.generate_content(prompt)
        explanation = response.text

        # Load repo topics
        def load_repos_from_file(filename="phet_repos.txt"):
            with open(filename, 'r') as f:
                return [line.strip() for line in f.readlines()]
        repos = load_repos_from_file()

        # Match repos in query
        matches = []
        for repo in repos:
            repo_name = repo.replace('-', ' ').lower()
            if repo.lower() in query.lower() or repo_name in query.lower():
                matches.append(repo)

        # Build PhET simulation links
        phet_links = []
        for repo in matches:
            link = f"https://phet.colorado.edu/sims/html/{repo}/latest/{repo}_en.html"
            phet_links.append({'topic': repo, 'link': link})

        return jsonify({
            'response': explanation,
            'matches': phet_links
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# Endpoint for further explanation
@app.route('/math_query_further', methods=['POST'])
def math_query_gemini_further():
    data = request.get_json()
    query = data.get('query', '')
    if not query:
        return jsonify({'error': 'No query provided'}), 400
    try:
        query_history.append(query)
        follow_up_prompt = f"Explain the concept '{query}' even more simply, like you're talking to a 5-year-old, with analogies or examples if needed."
        response = model.generate_content(follow_up_prompt)
        return jsonify({'response': response.text})
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/extract_pdf', methods=['POST'])
def extract_pdf():
    if 'file' not in request.files:
        return jsonify({'error': 'No file part'}), 400
    file = request.files['file']
    if file.filename == '':
        return jsonify({'error': 'No selected file'}), 400
    try:
        with pdfplumber.open(file) as pdf:
            text = ''
            for page in pdf.pages:
                text += page.extract_text() or ''
        return jsonify({'extracted_text': text})
    except Exception as e:
        return jsonify({'error': str(e)}), 500
    

def fix_multiplication(eq):
    eq = eq.replace("²", "^2").replace("^", "")
    eq = re.sub(r"(\d)([a-zA-Z])", r"\1*\2", eq)
    eq = re.sub(r"([a-zA-Z])([a-zA-Z])", r"\1*\2", eq)
    eq = re.sub(r"(sin|cos|tan|exp|log|sqrt)\*", r"\1", eq)
    return eq

def format_explanation(explanation):
    formatted = explanation.replace("\n", "<br>")
    formatted = re.sub(r"\\(.?)\\*", r"<strong>\1</strong>", formatted)
    formatted = re.sub(r"\(.?)\*", r"<em>\1</em>", formatted)
    return formatted

def get_ai_explanation(eq):
    try:
        model = genai.GenerativeModel("")
        response = model.generate_content(f"Explain step by step how to solve: {eq}")
        return format_explanation(response.text if response.text else "AI explanation unavailable.")
    except Exception as e:
        return f"AI explanation error: {str(e)}"
    
x, y, t = sp.symbols('x y t')
@socketio.on('process_equation')
def process_equation(data):
    equation_str = data.get('equation', '').strip()
    try:
        eq_fixed = fix_multiplication(equation_str)

        # Detect equation type
        exprs = [e.strip() for e in eq_fixed.split(';') if e.strip()]
        is_parametric = any(e.lower().startswith('x=') or e.lower().startswith('y=') for e in exprs)
        plot_type = "explicit"
        to_plot = None

        if is_parametric and len(exprs) == 2:
            expr_x = exprs[0].split('=', 1)[1]
            expr_y = exprs[1].split('=', 1)[1]
            expr_x, expr_y = fix_multiplication(expr_x), fix_multiplication(expr_y)
            plot_type = "parametric"
        elif '=' in eq_fixed:
            left, right = eq_fixed.split('=', 1)
            left = left.strip().lower()
            right = right.strip()
            if left in ['y', 'y(x)', 'y[t]', 'y(t)']:
                to_plot = right
                plot_type = "explicit"
            elif left in ['x', 'x(y)', 'x[t]', 'x(t)']:
                to_plot = right
                plot_type = "explicit_x"
            else:
                to_plot = eq_fixed.replace('=', '==')
                plot_type = "implicit"
        else:
            to_plot = eq_fixed
            plot_type = "explicit"

        if plot_type == "parametric":
            sx = sp.sympify(expr_x)
            sy = sp.sympify(expr_y)
        else:
            sym_expr = sp.sympify(to_plot)

        ai_explanation = get_ai_explanation(equation_str)

        class EquationScene(Scene):
            def construct(self):
                ax = Axes(
                    x_range=[-10, 10],
                    y_range=[-10, 10],
                    x_axis_config={"numbers_to_include": list(range(-10, 11))},
                    y_axis_config={"numbers_to_include": list(range(-10, 11))},
                    tips=False,
                )
                self.add(ax)
                self.add(ax.get_x_axis_label("x"), ax.get_y_axis_label("y"))

                try:
                    if plot_type == "explicit":
                        f = sp.lambdify(x, sym_expr, "numpy")
                        graph = ax.plot(lambda v: f(v), color=BLUE)
                        self.play(Create(graph))
                        label = Text(f"y = {sym_expr}", font_size=24)
                    elif plot_type == "explicit_x":
                        f = sp.lambdify(y, sym_expr, "numpy")
                        graph = ax.plot(lambda v: f(v), color=BLUE)
                        self.play(Create(graph))
                        label = Text(f"x = {sym_expr}", font_size=24)
                    elif plot_type == "parametric":
                        fx = sp.lambdify(t, sx, "numpy")
                        fy = sp.lambdify(t, sy, "numpy")
                        curve = ax.plot_parametric_curve(
                            lambda τ: np.array([fx(τ), fy(τ), 0]),
                            t_range=[-10, 10],
                            color=GREEN,
                        )
                        self.play(Create(curve))
                        label = Text(f"x = {sx}, y = {sy}", font_size=24)
                    else:
                        f = lambda x_val, y_val: float(sp.N(sym_expr.subs({x: x_val, y: y_val})))
                        curve = ax.plot_implicit_curve(f, color=RED)
                        self.play(Create(curve))
                        label = Text(f"{sym_expr} = 0", font_size=24)

                    label.to_edge(DOWN)
                    self.play(Write(label))
                    self.wait(1)

                except Exception:
                    error_text = Text("Cannot plot this equation", font_size=24, color=YELLOW)
                    self.play(Write(error_text))
                    self.wait(1)

        # Render the animation as PNG sequence in a temp dir
        with tempfile.TemporaryDirectory() as temp_dir:
            old_cwd = os.getcwd()
            os.chdir(temp_dir)
            try:
                config.media_dir = temp_dir
                # Set Manim to output PNG sequence
                with tempconfig({"format": "png", "disable_caching": True, "output_file": "output"}):
                    scene = EquationScene()
                    scene.render()

                # Find all PNGs in the output directory
                png_dir = os.path.join(temp_dir, "images", "output")
                png_files = []
                if os.path.exists(png_dir):
                    for file in sorted(os.listdir(png_dir)):
                        if file.endswith(".png"):
                            png_files.append(os.path.join(png_dir, file))
                else:
                    # Fallback: search all PNGs in temp_dir
                    for root, _, files in os.walk(temp_dir):
                        for file in files:
                            if file.endswith(".png"):
                                png_files.append(os.path.join(root, file))
                    png_files.sort()

                if not png_files:
                    emit('equation_error', {'error': "No PNG images generated by Manim."})
                    return

                # Read and encode all PNGs as base64
                png_base64_list = []
                for png_path in png_files:
                    with open(png_path, "rb") as f:
                        img_data = base64.b64encode(f.read()).decode()
                        png_base64_list.append(f"data:image/png;base64,{img_data}")

                emit('equation_processed', {
                    'animation_frames': png_base64_list,
                    'explanation': ai_explanation
                })
            finally:
                os.chdir(old_cwd)

    except (sp.SympifyError, ValueError, TypeError) as e:
        emit('equation_error', {'error': f"Invalid equation: {str(e)}"})
    except Exception as e:
        emit('equation_error', {'error': f"Unexpected error: {str(e)}"})

@socketio.on('connect')
def handle_connect():
    print("Client connected")

@socketio.on('disconnect')
def handle_disconnect():
    print("Client disconnected")


# --- Added for MathViz.tsx integration ---
def preprocess_equation(equation):
    # Replace ^ with ** for exponentiation
    eq = equation.replace('^', '**')
    # If equation is in the form 'y = ...' or 'x = ...', extract the right side
    if '=' in eq:
        left, right = eq.split('=', 1)
        left = left.strip().lower()
        right = right.strip()
        # Only extract right side if left is a variable
        if left in ['y', 'y(x)', 'y[t]', 'y(t)', 'x', 'x(y)', 'x[t]', 'x(t)']:
            eq = right
    return eq

@app.route('/solve_equation', methods=['POST'])
def solve_equation():
    data = request.get_json()
    equation = data.get('equation', '')
    try:
        eq = preprocess_equation(equation)
        expr = sp.sympify(eq)
        solution = sp.solve(expr)
        return jsonify({'solution': str(solution)})
    except Exception as e:
        return jsonify({'error': str(e)}), 400

@app.route('/ask_equation_question', methods=['POST'])
def ask_equation_question():
    data = request.get_json()
    equation = data.get('equation', '')
    question = data.get('question', '')
    try:
        prompt = f"Answer the following question about the equation.\nEquation: {equation}\nQuestion: {question}\nGive a clear, real-life relevant answer for a student."
        response = model.generate_content(prompt)
        answer = response.text if response.text else "No answer returned by Gemini."
        return jsonify({'answer': answer})
    except Exception as e:
        return jsonify({'error': str(e)}), 500
# --- End MathViz.tsx endpoints ---

# Only API and socket endpoints remain for React frontend integration

if __name__ == "__main__":
    try:
        # Try running on port 5001 if default port is taken
        socketio.run(app, debug=True, port=5001, host='0.0.0.0')
    except OSError as e:
        if e.errno == 10048:  # Port already in use
            print("Port 5001 is in use, trying alternative port 5002...")
            try:
                socketio.run(app, debug=True, port=5002, host='0.0.0.0')
            except OSError:
                print("Error: Both ports 5001 and 5002 are in use. Please free up one of these ports and try again.")
                print("You can free up ports by closing other running instances of this application")
                import sys
                sys.exit(1)
        else:
            raise  # Re-raise if it's a different error