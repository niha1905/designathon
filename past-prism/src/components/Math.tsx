import { useEffect, useRef, useState } from "react";
import { create, all } from 'mathjs';
const math = create(all);
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, FunctionSquare } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

// MathVisualizer component
export interface MathVisualizerProps {
  originalExpression: string;
  derivative: string;
  explanation: string;
}

export const MathVisualizer = ({ originalExpression, derivative, explanation }: MathVisualizerProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    canvas.width = canvas.offsetWidth * window.devicePixelRatio;
    canvas.height = canvas.offsetHeight * window.devicePixelRatio;
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    const width = canvas.offsetWidth;
    const height = canvas.offsetHeight;
    ctx.fillStyle = "hsl(220, 20%, 8%)";
    ctx.fillRect(0, 0, width, height);
    const centerX = width / 2;
    const centerY = height / 2;
    const scale = 30;
    ctx.strokeStyle = "hsl(220, 15%, 18%)";
    ctx.lineWidth = 1;
    for (let x = -width/2; x < width/2; x += scale) {
      ctx.beginPath();
      ctx.moveTo(centerX + x, 0);
      ctx.lineTo(centerX + x, height);
      ctx.stroke();
    }
    for (let y = -height/2; y < height/2; y += scale) {
      ctx.beginPath();
      ctx.moveTo(0, centerY + y);
      ctx.lineTo(width, centerY + y);
      ctx.stroke();
    }
    ctx.strokeStyle = "hsl(210, 20%, 92%)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, centerY);
    ctx.lineTo(width, centerY);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(centerX, 0);
    ctx.lineTo(centerX, height);
    ctx.stroke();
    // Use Gemini's output for plotting
    let originalFunc, derivativeFunc;
    try {
      originalFunc = math.compile(originalExpression.replace(/^y\s*=\s*/, ''));
    } catch {
      originalFunc = math.compile('x');
    }
    try {
      derivativeFunc = math.compile(derivative.replace(/^f'?\(x\)\s*=\s*/, ''));
    } catch {
      derivativeFunc = math.compile('x');
    }
    ctx.strokeStyle = "hsl(217, 91%, 60%)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    let firstPoint = true;
    for (let x = -width/(2*scale); x <= width/(2*scale); x += 0.1) {
      let y;
      try {
        y = originalFunc.evaluate({ x });
      } catch {
        y = x;
      }
      const pixelX = centerX + x * scale;
      const pixelY = centerY - y * scale;
      if (pixelY >= 0 && pixelY <= height) {
        if (firstPoint) {
          ctx.moveTo(pixelX, pixelY);
          firstPoint = false;
        } else {
          ctx.lineTo(pixelX, pixelY);
        }
      }
    }
    ctx.stroke();
    ctx.strokeStyle = "hsl(142, 76%, 50%)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    firstPoint = true;
    for (let x = -width/(2*scale); x <= width/(2*scale); x += 0.1) {
      let y;
      try {
        y = derivativeFunc.evaluate({ x });
      } catch {
        y = x;
      }
      const pixelX = centerX + x * scale;
      const pixelY = centerY - y * scale;
      if (pixelY >= 0 && pixelY <= height) {
        if (firstPoint) {
          ctx.moveTo(pixelX, pixelY);
          firstPoint = false;
        } else {
          ctx.lineTo(pixelX, pixelY);
        }
      }
    }
    ctx.stroke();
    ctx.fillStyle = "hsl(210, 20%, 92%)";
    ctx.font = "14px monospace";
    ctx.fillText("f(x)", 20, 30);
    ctx.fillStyle = "hsl(142, 76%, 50%)";
    ctx.fillText("f'(x)", 20, 50);
  }, [originalExpression, derivative]);
  return (
    <div className="w-full space-y-6 animate-fade-in">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="bg-gradient-surface border-border/50 shadow-elegant">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <FunctionSquare className="w-5 h-5 text-primary" />
              Original Function
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <Badge variant="outline" className="font-mono text-lg p-2 bg-muted/50">
                f(x) = {originalExpression}
              </Badge>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-surface border-border/50 shadow-elegant">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-accent" />
              Derivative
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <Badge variant="outline" className="font-mono text-lg p-2 bg-muted/50 border-accent/30">
                f'(x) = {derivative}
              </Badge>
            </div>
          </CardContent>
        </Card>
      </div>
      <Card className="bg-gradient-surface border-border/50 shadow-math">
        <CardHeader>
          <CardTitle className="text-xl">Visualization</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <canvas
            ref={canvasRef}
            className="w-full h-80 bg-background/50 rounded-b-lg"
            style={{ imageRendering: 'pixelated' }}
          />
          <div className="p-4 space-y-3">
            <div className="flex items-center gap-4 text-sm">
              <div className="flex items-center gap-2">
                <div className="w-4 h-1 bg-primary rounded"></div>
                <span>Original Function f(x)</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-1 bg-accent rounded"></div>
                <span>Derivative f'(x)</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
      <Card className="bg-gradient-surface border-border/50 shadow-elegant">
        <CardHeader>
          <CardTitle className="text-lg">Explanation</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground leading-relaxed">
            {explanation}
          </p>
        </CardContent>
      </Card>
    </div>
  );
};

// MathInput component
export interface MathInputProps {
  onSubmit: (expression: string) => void;
  placeholder?: string;
}

export const MathInput = ({ onSubmit, placeholder }: MathInputProps) => {
  const [value, setValue] = useState("");
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (value.trim()) {
      onSubmit(value);
      setValue("");
    }
  };
  return (
    <form onSubmit={handleSubmit} className="flex gap-2">
      <Input
        value={value}
        onChange={e => setValue(e.target.value)}
        placeholder={placeholder || "Enter a math expression"}
        className="font-mono"
      />
      <Button type="submit" className="bg-gradient-accent">Visualize</Button>
    </form>
  );
};
import React from 'react';
import { io } from 'socket.io-client';
import { ManimAnimation } from './ManimAnimation';

const socket = io('http://localhost:5001'); // Use your backend URL

export const MathViz = () => {
  const [equation, setEquation] = useState('');
  const [frames, setFrames] = useState<string[]>([]);
  const [explanation, setExplanation] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    socket.on('equation_processed', (data) => {
      setFrames(data.animation_frames || []);
      setExplanation(data.explanation);
      setError('');
    });
    socket.on('equation_error', (data) => {
      setError(data.error);
      setFrames([]);
      setExplanation('');
    });
    return () => {
      socket.off('equation_processed');
      socket.off('equation_error');
    };
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setFrames([]);
    setExplanation('');
    socket.emit('process_equation', { equation });
  };

  return (
    <div>
      <form onSubmit={handleSubmit}>
        <input
          value={equation}
          onChange={e => setEquation(e.target.value)}
          placeholder="Enter equation (e.g. y=x^2)"
        />
        <button type="submit">Process</button>
      </form>
      {error && <div style={{ color: 'red' }}>{error}</div>}
      {frames.length > 0 && (
        <ManimAnimation frames={frames} fps={24} />
      )}
      {explanation && (
        <div dangerouslySetInnerHTML={{ __html: explanation }} />
      )}
    </div>
  );
};