# Designathon 🎨🧠

## Overview

Designathon is an advanced full-stack educational platform that combines AI-powered mathematics learning with interactive visualization tools. The application features Google Gemini 2.0 Flash integration, Manim animations for mathematical concepts, mind map generation, PhET simulation integration, and real-time WebSocket communication for dynamic content delivery.

## 🚀 Key Features

### AI-Powered Learning
- **Gemini 2.0 Flash Integration** - Advanced AI model for intelligent explanations and content generation
- **Child-Friendly Math Explanations** - Simplified, age-appropriate concept explanations
- **Follow-up Query Support** - Deeper explanations with analogies and examples
- **Query History Tracking** - Maintains conversation context for better learning experience

### Mathematical Visualization
- **Manim Animation Engine** - Professional-quality mathematical animations
- **Multiple Equation Types Support**:
  - Explicit functions (y = f(x))
  - Parametric equations (x(t), y(t))
  - Implicit equations
  - Inverse functions (x = f(y))
- **Real-time Equation Processing** - WebSocket-based instant visualization
- **Interactive Animation Frames** - PNG sequence generation and base64 encoding

### Mind Map Generation
- **AI-Generated Mind Maps** - Structured topic visualization
- **Node-Edge Format** - Clear hierarchical representation
- **Duplicate Edge Removal** - Clean and optimized mind map outputs
- **Metadata Support** - Categories, descriptions, dates, locations, and people tags

### PhET Simulation Integration
- **Automatic Simulation Matching** - Intelligent topic-to-simulation mapping
- **Interactive Science Simulations** - Direct links to PhET Colorado simulations
- **Repository-based Matching** - Pre-configured simulation library (phet_repos.txt)

### Document Processing
- **PDF Text Extraction** - Extract content from uploaded PDF files using pdfplumber
- **Secure File Upload** - Werkzeug secure filename handling

## 📁 Project Structure

```
designathon/
├── Backend/
│   ├── main.py           # Main Flask application with all endpoints
│   ├── app.py            # Application configuration
│   ├── details.py        # Additional functionality
│   └── .env              # Environment variables (GEMINI_API_KEY)
├── past-prism/          # Historical data/event processing module
├── node_modules/        # Frontend JavaScript dependencies
├── package.json         # React application configuration
├── package-lock.json    # Locked dependency versions
├── phet_repos.txt       # PhET simulation repository references
└── trail.py             # Additional Python utilities
```

## 🛠️ Tech Stack

**Backend:**
- **Flask** - Web framework with REST API and WebSocket support
- **Flask-SocketIO** - Real-time bidirectional communication
- **Flask-CORS** - Cross-origin resource sharing

**AI/ML:**
- **Google Generative AI** - Gemini 2.0 Flash model
- **Manim** - Mathematical animation engine
- **SymPy** - Symbolic mathematics library
- **NumPy** - Numerical computing

**Frontend:**
- **React** ^18.2.0
- **React-DOM** ^18.2.0
- **TypeScript** ^19.1.9
- **Lucide React** - Icons
- **Vite/Flow** - Build tools

**Document Processing:**
- **pdfplumber** - PDF text extraction
- **Werkzeug** - Secure file handling

**Utilities:**
- **python-dotenv** - Environment variable management
- **base64** - Image encoding for animation frames

## 💻 Installation

### Prerequisites
- Python 3.8+
- Node.js 14+ and npm
- Google Gemini API key
- LaTeX (for Manim rendering)
- Cairo graphics library (for Manim)

### Backend Setup

1. **Clone the repository:**
```bash
git clone https://github.com/niha1905/designathon.git
cd designathon
```

2. **Install Python dependencies:**
```bash
cd Backend
pip install flask flask-socketio flask-cors google-generativeai manim sympy numpy pdfplumber werkzeug python-dotenv
```

3. **Configure environment variables:**

Create `.env` file in Backend directory:
```
GEMINI_API_KEY=your_gemini_api_key_here
```

4. **Run the Flask backend:**
```bash
python main.py
```

The server will attempt to start on port 5001, or 5002 if 5001 is occupied.

### Frontend Setup

1. **Install Node dependencies:**
```bash
cd ..
npm install
```

2. **Start the React development server:**
```bash
npm start
```

## 📡 API Endpoints

### REST API Endpoints

#### POST `/query`
**Mind Map Generation**
- **Description:** Generate AI-powered mind maps for any topic
- **Request Body:**
  ```json
  {
    "query": "Topic name or concept"
  }
  ```
- **Response:** Plain text with nodes and edges format

#### POST `/math_query`
**Math Concept Explanation**
- **Description:** Get child-friendly math explanations with PhET simulations
- **Request Body:**
  ```json
  {
    "query": "Mathematical concept or question"
  }
  ```
- **Response:**
  ```json
  {
    "response": "Explanation text",
    "matches": [
      {
        "topic": "simulation-name",
        "link": "https://phet.colorado.edu/..."
      }
    ]
  }
  ```

#### POST `/math_query_further`
**Detailed Math Explanation**
- **Description:** Get even simpler explanations with analogies
- **Request Body:**
  ```json
  {
    "query": "Concept to explain further"
  }
  ```

#### POST `/extract_pdf`
**PDF Text Extraction**
- **Description:** Extract text content from uploaded PDF files
- **Request:** Multipart form-data with 'file' field
- **Response:**
  ```json
  {
    "extracted_text": "PDF content"
  }
  ```

#### POST `/solve_equation`
**Equation Solver**
- **Description:** Solve mathematical equations symbolically
- **Request Body:**
  ```json
  {
    "equation": "x^2 + 2x + 1 = 0"
  }
  ```
- **Response:**
  ```json
  {
    "solution": "[-1]"
  }
  ```

#### POST `/ask_equation_question`
**Equation Q&A**
- **Description:** Ask questions about equations with real-life context
- **Request Body:**
  ```json
  {
    "equation": "y = x^2",
    "question": "What does this represent?"
  }
  ```

### WebSocket Events

#### Event: `process_equation`
**Real-time Equation Animation**
- **Description:** Generate Manim animations for equations
- **Emit Data:**
  ```json
  {
    "equation": "y = sin(x)"
  }
  ```
- **Response Events:**
  - `equation_processed`: Success with animation frames
    ```json
    {
      "animation_frames": ["data:image/png;base64,..."],
      "explanation": "AI-generated explanation"
    }
    ```
  - `equation_error`: Error occurred
    ```json
    {
      "error": "Error message"
    }
    ```

## 🎯 Usage Examples

### Mind Map Generation
```bash
curl -X POST http://localhost:5001/query \
  -H "Content-Type: application/json" \
  -d '{"query": "Machine Learning"}'
```

### Math Query with PhET Simulations
```bash
curl -X POST http://localhost:5001/math_query \
  -H "Content-Type: application/json" \
  -d '{"query": "What is friction?"}'
```

### WebSocket Connection (JavaScript)
```javascript
import io from 'socket.io-client';

const socket = io('http://localhost:5001');

socket.emit('process_equation', { equation: 'y = x^2' });

socket.on('equation_processed', (data) => {
  console.log('Animation frames:', data.animation_frames.length);
  console.log('Explanation:', data.explanation);
});
```

## 🔥 Advanced Features

### Equation Type Detection
The application automatically detects and handles:
- **Explicit:** `y = x^2` or `f(x) = ...`
- **Parametric:** `x = cos(t); y = sin(t)`
- **Implicit:** `x^2 + y^2 = 25`
- **Inverse:** `x = y^2`

### Automatic Multiplication Fixing
Intelligent parsing handles:
- `2x` → `2*x`
- `xy` → `x*y`
- `sin^2` → `sin**2`
- Preserves functions like `sin`, `cos`, `tan`, `exp`, `log`, `sqrt`

### Multi-port Fallback
Automatic port selection:
1. Attempts port 5001
2. Falls back to 5002 if occupied
3. Clear error messages if both ports unavailable

## 📝 PhET Simulation Integration

The application includes a curated list of PhET simulations stored in `phet_repos.txt`. When users ask math/science questions, the system:
1. Matches query terms to simulation topics
2. Generates direct links to PhET interactive simulations
3. Returns relevant educational resources alongside AI explanations

Example matches:
- "friction" → Friction simulation
- "waves" → Wave Interference
- "circuits" → Circuit Construction Kit

## 🔐 Configuration

### Environment Variables
```
GEMINI_API_KEY=your_api_key_here
```

### Manim Configuration
The application uses:
- **Format:** PNG sequence
- **Output Directory:** Temporary directory (auto-cleaned)
- **Media Directory:** Configurable per render
- **Caching:** Disabled for real-time generation

### SocketIO Configuration
- **CORS:** Enabled for all origins (`*`)
- **Host:** `0.0.0.0` (accessible externally)
- **Debug:** Enabled in development

## 🤝 Contributing

Contributions are welcome! Areas for improvement:
- Additional equation types support
- More PhET simulation mappings
- Enhanced mind map visualization
- Mobile responsive design
- Performance optimizations

## 📝 Notes

- Manim rendering requires LaTeX and Cairo installed
- Large equations may take time to render
- WebSocket connection required for real-time animations
- Query history maintained during session

## 📜 License

MIT License

## 👤 Author

**Nihaarika S**

Department of Computer Science and Engineering  
SRM Institute of Science and Technology, Chennai, India

📧 [ns1490@srmist.edu.in](mailto:ns1490@srmist.edu.in)  
🌐 [LinkedIn](https://www.linkedin.com/in/nihaarika-s-23033a259/)

## 🙏 Acknowledgments

- **Google Gemini AI** - Advanced AI model for explanations
- **Manim Community** - Mathematical animation framework
- **PhET Interactive Simulations** - Educational resources
- **Flask & SocketIO** - Real-time web framework
- **Designathon Organizers** - Competition opportunity
