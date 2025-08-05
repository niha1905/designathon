import * as React from 'react';
import { useState, useEffect } from 'react';
import { ManimAnimation } from '@/components/ManimAnimation';
import { MathVisualizer } from '@/components/Math';
import { io } from 'socket.io-client';
import { Navigation } from '@/components/Navigation';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Calculator, Brain, BookOpen, Lightbulb, BarChart3, Settings } from 'lucide-react';
import { toast } from 'sonner';
// import { MathViz } from '@/components/Math';

const MathViz = () => {
  const [conceptQuery, setConceptQuery] = useState('');
  const [equation, setEquation] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [conceptResponse, setConceptResponse] = useState('');
  const [repoLinks, setRepoLinks] = useState([]);
  const [furtherResponse, setFurtherResponse] = useState('');
  const [showFurtherButtons, setShowFurtherButtons] = useState(false);
  // Socket.IO states for equation visualization
  const [equationFrames, setEquationFrames] = useState<string[]>([]);
  const [equationExplanation, setEquationExplanation] = useState('');
  const [equationError, setEquationError] = useState('');
  const [localGraph, setLocalGraph] = useState<{original: string, derivative: string, explanation: string} | null>(null);
  const [geminiAnswer, setGeminiAnswer] = useState('');
  const [geminiSolution, setGeminiSolution] = useState('');
  const [question, setQuestion] = useState('');
  const [geminiQuestionAnswer, setGeminiQuestionAnswer] = useState('');

  // Create socket connection (outside component scope to avoid multiple connections)
  const socket = io('http://localhost:5001');

  useEffect(() => {
    socket.on('equation_processed', (data) => {
      setEquationFrames(data.animation_frames || []);
      setEquationExplanation(data.explanation);
      setEquationError('');
      setIsLoading(false);
      toast.success('Visualization created!');
    });
    socket.on('equation_error', (data) => {
      setEquationError(data.error);
      setEquationFrames([]);
      setEquationExplanation('');
      setIsLoading(false);
      toast.error(data.error);
    });
    return () => {
      socket.off('equation_processed');
      socket.off('equation_error');
    };
  }, []);

  const handleConceptSearch = async () => {
    if (!conceptQuery.trim()) {
      toast.error('Please describe your math doubt');
      return;
    }
    setIsLoading(true);
    setFurtherResponse('');
    setShowFurtherButtons(false);
    toast.loading('Querying Gemini for math concept...');
    try {
      const res = await fetch('http://127.0.0.1:5001/math_query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: conceptQuery }),
      });
      const data = await res.json();
      setConceptResponse(data.response || data.error || 'No response');
      setRepoLinks(Array.isArray(data.matches) ? data.matches : []);
      setShowFurtherButtons(true);
      if (data.response) {
        toast.success('Received Gemini response');
      } else {
        toast.error(data.error || 'No response from Gemini');
      }
    } catch (err) {
      setConceptResponse('Error connecting to backend');
      setRepoLinks([]);
      setShowFurtherButtons(false);
      toast.error('Error connecting to backend');
    }
    setIsLoading(false);
  };

  const handleExplainFurther = async () => {
    setIsLoading(true);
    toast.loading('Getting an even simpler explanation...');
    try {
      const res = await fetch('http://127.0.0.1:5001/math_query_further', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: conceptQuery }),
      });
      const data = await res.json();
      setFurtherResponse(data.response || data.error || 'No response');
      if (data.response) {
        toast.success('Received simpler explanation');
      } else {
        toast.error(data.error || 'No response from Gemini');
      }
    } catch (err) {
      setFurtherResponse('Error connecting to backend');
      toast.error('Error connecting to backend');
    }
    setIsLoading(false);
  };

  const handleUnderstood = () => {
    setShowFurtherButtons(false);
    setFurtherResponse('');
  };

  const handleEquationVisualize = async () => {
    if (!equation.trim()) {
      toast.error('Please enter an equation to visualize');
      return;
    }
    setIsLoading(true);
    setEquationError('');
    setEquationFrames([]);
    setEquationExplanation('');
    setLocalGraph(null);
    setGeminiAnswer('');
    toast.loading('Querying Gemini for derivative and explanation...');
    try {
      const res = await fetch('http://127.0.0.1:5001/math_query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: equation }),
      });
      const data = await res.json();
      // Expect Gemini to return { response, derivative, explanation }
      const derivative = data.derivative || '';
      const explanation = data.explanation || data.response || '';
      setLocalGraph({
        original: equation,
        derivative: derivative,
        explanation: explanation
      });
      setGeminiAnswer(explanation);
      if (derivative && explanation) {
        toast.success('Received Gemini derivative and explanation');
      } else {
        toast.error(data.error || 'No response from Gemini');
      }
    } catch (err) {
      setGeminiAnswer('Error connecting to backend');
      toast.error('Error connecting to backend');
    }
    // 3. Trigger Manim animation
    toast.loading('Creating Manim animation...');
    socket.emit('process_equation', { equation });
    setIsLoading(false);
  };

  // Solve equation using Gemini
  const handleSolveEquation = async () => {
    if (!equation.trim()) {
      toast.error('Please enter an equation to solve');
      return;
    }
    setIsLoading(true);
    setGeminiSolution('');
    toast.loading('Solving equation with Gemini...');
    try {
      const res = await fetch('http://127.0.0.1:5001/solve_equation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ equation }),
      });
      const data = await res.json();
      setGeminiSolution(data.solution || data.error || 'No solution');
      if (data.solution) {
        toast.success('Gemini solved the equation');
      } else {
        toast.error(data.error || 'No solution from Gemini');
      }
    } catch (err) {
      setGeminiSolution('Error connecting to backend');
      toast.error('Error connecting to backend');
    }
    setIsLoading(false);
  };

  // Ask Gemini a question about the equation
  const handleAskQuestion = async () => {
    if (!equation.trim() || !question.trim()) {
      toast.error('Enter both an equation and a question');
      return;
    }
    setIsLoading(true);
    setGeminiQuestionAnswer('');
    toast.loading('Asking Gemini...');
    try {
      const res = await fetch('http://127.0.0.1:5001/ask_equation_question', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ equation, question }),
      });
      const data = await res.json();
      setGeminiQuestionAnswer(data.answer || data.error || 'No answer');
      if (data.answer) {
        toast.success('Gemini answered your question');
      } else {
        toast.error(data.error || 'No answer from Gemini');
      }
    } catch (err) {
      setGeminiQuestionAnswer('Error connecting to backend');
      toast.error('Error connecting to backend');
    }
    setIsLoading(false);
  };

  const popularConcepts = [
    { title: 'What is Calculus?', category: 'Fundamentals' },
    { title: 'Understanding Derivatives', category: 'Calculus' },
    { title: 'Linear Algebra Basics', category: 'Algebra' },
    { title: 'Trigonometric Functions', category: 'Trigonometry' },
  ];

  const sampleEquations = [
    { equation: 'y = sin(x)', description: 'Sine wave function' },
    { equation: 'y = x² + 2x + 1', description: 'Quadratic function' },
    { equation: 'y = e^x', description: 'Exponential function' },
    { equation: 'x² + y² = r²', description: 'Circle equation' },
  ];

  return (
    <div className="min-h-screen bg-gradient-surface">
      <Navigation />
      
      <div className="container mx-auto px-4 pt-24 pb-12">
        {/* Header */}
        <div className="text-center mb-12 animate-fade-in">
          <div className="flex items-center justify-center mb-4">
            <Brain className="w-8 h-8 text-accent mr-3" />
            <h1 className="text-4xl md:text-5xl font-bold bg-gradient-accent bg-clip-text text-transparent">
              Mathmorphosis Visualizer
            </h1>
          </div>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Transform mathematical concepts into visual understanding through interactive explanations and dynamic visualizations
          </p>
        </div>

        {/* Main Tabs Interface */}
        <Tabs defaultValue="concepts" className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-8">
            <TabsTrigger value="concepts" className="flex items-center gap-2">
              <Lightbulb className="w-4 h-4" />
              Concepts
            </TabsTrigger>
            <TabsTrigger value="equations" className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4" />
              Equation Visualizations
            </TabsTrigger>
          </TabsList>

          {/* Concepts Tab */}
          <TabsContent value="concepts">
            <div className="grid lg:grid-cols-3 gap-8">
              {/* Main Input */}
              <div className="lg:col-span-2">
                <Card className="p-6 bg-card/50 backdrop-blur-sm border-border hover:shadow-elegant transition-all duration-300">
                  <div className="flex items-center mb-4">
                    <BookOpen className="w-6 h-6 text-primary mr-2" />
                    <h2 className="text-2xl font-bold">Describe Your Math Doubt</h2>
                  </div>
                  <p className="text-muted-foreground mb-6">
                    Ask any mathematical question, from basic concepts to complex theories. We'll trace it back to fundamentals and build understanding step by step.
                  </p>
                  
                  <div className="space-y-4">
                    <Textarea
                      placeholder="e.g., Why do we integrate in calculus? What is the purpose of derivatives? How do matrices work?"
                      value={conceptQuery}
                      onChange={(e) => setConceptQuery(e.target.value)}
                      className="min-h-[120px] resize-none"
                    />
                    <Button 
                      onClick={handleConceptSearch} 
                      disabled={isLoading}
                      className="w-full bg-gradient-primary hover:shadow-glow"
                    >
                      <Brain className="w-4 h-4 mr-2" />
                      Start Learning Journey
                    </Button>
                    {/* Gemini Math Concept Response Display */}
                    {conceptResponse && (
                      <>
                        <Card className="mt-4 p-4 bg-muted/30">
                          <h4 className="font-semibold mb-2"> Response:</h4>
                          <p className="whitespace-pre-line text-muted-foreground">{conceptResponse}</p>
                          {repoLinks.length > 0 && (
                            <div className="mt-4">
                              <h4 className="font-semibold mb-2">Related PhET Simulations:</h4>
                              <ul className="list-disc pl-5">
                                {repoLinks.map((repo, idx) => (
                                  <li key={idx}>
                                    <a href={repo.link} target="_blank" rel="noopener noreferrer" className="text-primary underline">{repo.topic}</a>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </Card>
                        {showFurtherButtons && (
                          <div className="flex gap-2 justify-end mt-2">
                            <Button className="bg-gradient-accent hover:shadow-accent" onClick={handleExplainFurther} disabled={isLoading}>Explain Further</Button>
                            <Button variant="outline" onClick={handleUnderstood} disabled={isLoading}>Understood</Button>
                          </div>
                        )}
                        {furtherResponse && (
                          <Card className="mt-4 p-4 bg-muted/30 border border-accent">
                            <h4 className="font-semibold mb-2">Even Simpler Explanation:</h4>
                            <p className="whitespace-pre-line text-muted-foreground">{furtherResponse}</p>
                          </Card>
                        )}
                      </>
                    )}
                  </div>
                </Card>
              </div>

              {/* Popular Concepts */}
              <div>
                <Card className="p-6 bg-card/30 backdrop-blur-sm border-border">
                  <h3 className="text-lg font-bold mb-4 flex items-center">
                    <Lightbulb className="w-5 h-5 text-accent mr-2" />
                    Popular Concepts
                  </h3>
                  <div className="space-y-3">
                    {popularConcepts.map((concept, index) => (
                      <Card 
                        key={index} 
                        className="p-3 bg-muted/30 hover:bg-muted/50 transition-all duration-300 cursor-pointer group"
                        onClick={() => setConceptQuery(concept.title)}
                      >
                        <h4 className="font-medium text-sm group-hover:text-primary transition-colors">{concept.title}</h4>
                        <p className="text-xs text-accent mt-1">{concept.category}</p>
                      </Card>
                    ))}
                  </div>
                </Card>
              </div>
            </div>
          </TabsContent>

          {/* Equations Tab */}
          <TabsContent value="equations">
            <div className="grid lg:grid-cols-3 gap-8">
              {/* Main Input */}
              <div className="lg:col-span-2">
                <Card className="p-6 bg-card/50 backdrop-blur-sm border-border hover:shadow-elegant transition-all duration-300">
                  <div className="flex items-center mb-4">
                    <Calculator className="w-6 h-6 text-accent mr-2" />
                    <h2 className="text-2xl font-bold">Enter Your Equation</h2>
                  </div>
                  <p className="text-muted-foreground mb-6">
                    Input any mathematical equation and watch it come to life through interactive visualizations. Adjust parameters and see real-time changes.
                  </p>
                  
                  <div className="space-y-4">
                    <div className="flex gap-2">
                      <Input
                        placeholder="e.g., y = sin(x), y = x² + 2x + 1, x² + y² = 25"
                        value={equation}
                        onChange={(e) => setEquation(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && handleEquationVisualize()}
                        className="flex-1 font-mono"
                      />
                      <Button 
                        onClick={handleEquationVisualize} 
                        disabled={isLoading}
                        className="bg-gradient-accent hover:shadow-accent"
                      >
                        <BarChart3 className="w-4 h-4" />
                      </Button>
                      <Button
                        onClick={handleSolveEquation}
                        disabled={isLoading}
                        className="bg-gradient-primary"
                      >
                        Solve
                      </Button>
                    </div>
                    <div className="flex gap-2 mt-2">
                      <Input
                        placeholder="Ask  about this equation..."
                        value={question}
                        onChange={e => setQuestion(e.target.value)}
                        className="flex-1 font-mono"
                      />
                      <Button
                        onClick={handleAskQuestion}
                        disabled={isLoading || !equation.trim() || !question.trim()}
                        className="bg-gradient-accent"
                      >
                        Ask doubts
                      </Button>
                    </div>
                    {/* 1. Local Graph Visualization */}
                    {localGraph && (
                      <MathVisualizer
                        originalExpression={localGraph.original}
                        derivative={localGraph.derivative}
                        explanation={localGraph.explanation}
                      />
                    )}
                    {/* 2. Gemini AI Answer */}
                    {geminiAnswer && (
                      <Card className="mt-4 p-4 bg-muted/30">
                        <h4 className="font-semibold mb-2"> AI Explanation:</h4>
                        <p className="whitespace-pre-line text-muted-foreground">{geminiAnswer}</p>
                      </Card>
                    )}
                    {/* 3. Manim Animation */}
                    {equationError && (
                      <div className="text-red-500 mt-2">{equationError}</div>
                    )}
                    {equationFrames.length > 0 && (
                      <ManimAnimation frames={equationFrames} fps={24} />
                    )}
                    {equationExplanation && (
                      <Card className="mt-4 p-4 bg-muted/30">
                        <h4 className="font-semibold mb-2">Manim AI Explanation:</h4>
                        <div dangerouslySetInnerHTML={{ __html: equationExplanation }} />
                      </Card>
                    )}
                    {geminiSolution && (
                      <Card className="mt-4 p-4 bg-muted/30">
                        <h4 className="font-semibold mb-2"> Solution:</h4>
                        <p className="whitespace-pre-line text-muted-foreground">{geminiSolution}</p>
                      </Card>
                    )}
                    {geminiQuestionAnswer && (
                      <Card className="mt-4 p-4 bg-muted/30">
                        <h4 className="font-semibold mb-2"> Answer:</h4>
                        <p className="whitespace-pre-line text-muted-foreground">{geminiQuestionAnswer}</p>
                      </Card>
                    )}
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" className="flex items-center gap-2">
                        <Settings className="w-4 h-4" />
                        Parameters
                      </Button>
                      <Button variant="outline" size="sm">
                        2D Graph
                      </Button>
                      <Button variant="outline" size="sm">
                        3D Plot
                      </Button>
                    </div>
                  </div>
                </Card>
              </div>

              {/* Sample Equations */}
              <div>
                <Card className="p-6 bg-card/30 backdrop-blur-sm border-border">
                  <h3 className="text-lg font-bold mb-4 flex items-center">
                    <Calculator className="w-5 h-5 text-primary mr-2" />
                    Sample Equations
                  </h3>
                  <div className="space-y-3">
                    {sampleEquations.map((sample, index) => (
                      <Card 
                        key={index} 
                        className="p-3 bg-muted/30 hover:bg-muted/50 transition-all duration-300 cursor-pointer group"
                        onClick={() => setEquation(sample.equation)}
                      >
                        <h4 className="font-mono text-sm group-hover:text-accent transition-colors">{sample.equation}</h4>
                        <p className="text-xs text-muted-foreground mt-1">{sample.description}</p>
                      </Card>
                    ))}
                  </div>
                </Card>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default MathViz;