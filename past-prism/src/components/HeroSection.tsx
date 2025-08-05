import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Clock, Calculator, ArrowRight, BookOpen, Brain } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const HeroSection = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen pt-16 bg-gradient-surface">
      {/* Hero Content */}
      <div className="container mx-auto px-4 py-20 text-center">
        <div className="max-w-4xl mx-auto animate-fade-in">
          <h1 className="text-5xl md:text-7xl font-bold mb-6 bg-gradient-primary bg-clip-text text-transparent">
            Sine2Times
            <span className="block text-accent">.ai</span>
          </h1>
          <p className="text-xl md:text-2xl text-muted-foreground mb-12 max-w-2xl mx-auto">
            Where mathematics meets history through AI-powered interactive visualizations 
            and intelligent discovery
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-16">
            <Button 
              size="lg" 
              onClick={() => navigate('/historian')}
              className="group bg-gradient-primary hover:shadow-glow transition-all duration-300"
            >
              <Clock className="w-5 h-5 mr-2 group-hover:animate-float" />
              Explore History
              <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
            </Button>
            <Button 
              size="lg" 
              variant="outline"
              onClick={() => navigate('/mathviz')}
              className="group border-accent text-accent hover:bg-accent hover:text-accent-foreground transition-all duration-300"
            >
              <Calculator className="w-5 h-5 mr-2 group-hover:animate-float" />
              Visualize Math
              <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
            </Button>
          </div>
        </div>

        {/* Feature Cards */}
        <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          <Card className="p-8 bg-card/50 backdrop-blur-sm border-border hover:shadow-elegant transition-all duration-500 group cursor-pointer"
                onClick={() => navigate('/historian')}>
            <div className="text-center">
              <div className="w-16 h-16 bg-gradient-primary rounded-full flex items-center justify-center mx-auto mb-6 group-hover:animate-pulse-glow transition-all duration-300">
                <BookOpen className="w-8 h-8 text-primary-foreground" />
              </div>
              <h3 className="text-2xl font-bold mb-4 text-foreground">Timeless Historian</h3>
              <p className="text-muted-foreground mb-6">
                Discover historical events through interactive timelines and mind maps. 
                Explore cause-and-effect relationships that shaped our world.
              </p>
              <ul className="text-sm text-muted-foreground space-y-2">
                <li>• Interactive timeline visualizations</li>
                <li>• Event relationship mapping</li>
                <li>• Upload historical context</li>
                <li>• Collaborative discovery</li>
              </ul>
            </div>
          </Card>

          <Card className="p-8 bg-card/50 backdrop-blur-sm border-border hover:shadow-elegant transition-all duration-500 group cursor-pointer"
                onClick={() => navigate('/mathviz')}>
            <div className="text-center">
              <div className="w-16 h-16 bg-gradient-accent rounded-full flex items-center justify-center mx-auto mb-6 group-hover:animate-pulse-glow transition-all duration-300">
                <Brain className="w-8 h-8 text-accent-foreground" />
              </div>
              <h3 className="text-2xl font-bold mb-4 text-foreground">Mathmorphosis Visualizer</h3>
              <p className="text-muted-foreground mb-6">
                Transform mathematical concepts into visual understanding. 
                From basic doubts to complex equations - see math come alive.
              </p>
              <ul className="text-sm text-muted-foreground space-y-2">
                <li>• Concept explanations from root up</li>
                <li>• Interactive equation visualizations</li>
                <li>• Step-by-step learning progression</li>
                <li>• Real-time parameter adjustments</li>
              </ul>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};