import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Activity, Brain, Shield, ArrowRight, Stethoscope, LogOut, History, User } from "lucide-react";
import SymptomInput from "@/components/SymptomInput";
import DiagnosisResults from "@/components/DiagnosisResults";
import Auth from "@/components/Auth";
import { diagnosisService } from "@/services/diagnosisService";
import { useToast } from "@/hooks/use-toast";
import heroImage from "@/assets/hero-medical-ai.jpg";

const Index = () => {
  const [showInput, setShowInput] = useState(false);
  const [diagnosisData, setDiagnosisData] = useState(null);
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showAuth, setShowAuth] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const currentUser = await diagnosisService.getCurrentUser();
      if (currentUser) {
        setUser(currentUser);
      } else {
        setShowAuth(true);
      }
    } catch (error) {
      setShowAuth(true);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAuthSuccess = () => {
    setShowAuth(false);
    checkAuth();
  };

  const handleSignOut = async () => {
    try {
      await diagnosisService.signOut();
      setUser(null);
      setShowAuth(true);
      toast({
        title: "Signed out",
        description: "You have been signed out successfully.",
      });
    } catch (error) {
      toast({
        title: "Sign out failed",
        description: "Unable to sign out. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleDiagnosisComplete = (data: any) => {
    setDiagnosisData(data);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (showAuth) {
    return <Auth onAuthSuccess={handleAuthSuccess} />;
  }

  if (diagnosisData) {
    return (
      <DiagnosisResults 
        data={diagnosisData} 
        onReset={() => {
          setDiagnosisData(null);
          setShowInput(false);
        }}
      />
    );
  }

  if (showInput) {
    return (
      <SymptomInput 
        onComplete={handleDiagnosisComplete}
        onBack={() => setShowInput(false)}
      />
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted">
      {/* Navigation */}
      <nav className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
              <Stethoscope className="w-6 h-6 text-primary" />
              <span className="font-bold text-lg">Symptom Sensei AI</span>
            </div>
            <div className="flex items-center gap-4">
              <span className="text-sm text-muted-foreground">
                Welcome, {user?.user_metadata?.full_name || 'User'}
              </span>
              <Button variant="ghost" size="sm" onClick={handleSignOut}>
                <LogOut className="mr-2 h-4 w-4" />
                Sign Out
              </Button>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section with Background */}
      <section className="relative container mx-auto px-4 pt-20 pb-16 overflow-hidden">
        <div className="absolute inset-0 opacity-10 pointer-events-none">
          <img 
            src={heroImage} 
            alt="" 
            className="w-full h-full object-cover"
          />
        </div>
        <div className="relative text-center max-w-4xl mx-auto">
          <div className="flex justify-center mb-6">
            <div className="p-4 rounded-2xl bg-primary/10 backdrop-blur-sm">
              <Stethoscope className="w-16 h-16 text-primary" />
            </div>
          </div>
          <h1 className="text-5xl md:text-6xl font-bold mb-6 bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
            Symptom Sensei AI
          </h1>
          <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
            Advanced multimodal AI-powered medical assistant. Get instant diagnosis with explainable reasoning, 
            precautions, and actionable recommendations.
          </p>
          <Button 
            size="lg" 
            onClick={() => setShowInput(true)}
            className="bg-primary hover:bg-primary/90 text-primary-foreground px-8 py-6 text-lg rounded-xl shadow-lg hover:shadow-xl transition-all"
          >
            Start Diagnosis <ArrowRight className="ml-2" />
          </Button>
        </div>
      </section>

      {/* Features Section */}
      <section className="container mx-auto px-4 py-16">
        <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
          <Card className="p-6 border-2 hover:border-primary/50 transition-colors">
            <div className="p-3 rounded-lg bg-primary/10 w-fit mb-4">
              <Brain className="w-8 h-8 text-primary" />
            </div>
            <h3 className="text-xl font-semibold mb-3">Multimodal Input</h3>
            <p className="text-muted-foreground">
              Describe symptoms via text, voice, or upload images of wounds and rashes for comprehensive analysis.
            </p>
          </Card>

          <Card className="p-6 border-2 hover:border-primary/50 transition-colors">
            <div className="p-3 rounded-lg bg-secondary/10 w-fit mb-4">
              <Activity className="w-8 h-8 text-secondary" />
            </div>
            <h3 className="text-xl font-semibold mb-3">Explainable AI</h3>
            <p className="text-muted-foreground">
              Get transparent reasoning with confidence scores, differential diagnoses, and step-by-step explanations.
            </p>
          </Card>

          <Card className="p-6 border-2 hover:border-primary/50 transition-colors">
            <div className="p-3 rounded-lg bg-accent/10 w-fit mb-4">
              <Shield className="w-8 h-8 text-accent" />
            </div>
            <h3 className="text-xl font-semibold mb-3">Actionable Guidance</h3>
            <p className="text-muted-foreground">
              Receive precautions, home remedies, triage timing, and downloadable reports for your records.
            </p>
          </Card>
        </div>
      </section>

      {/* Disclaimer */}
      <section className="container mx-auto px-4 py-8 max-w-4xl">
        <Card className="p-6 bg-warning/10 border-warning/30">
          <p className="text-sm text-foreground/80 text-center">
            <strong>Medical Disclaimer:</strong> Symptom Sensei AI is for informational purposes only and does not replace professional medical advice. 
            Always consult qualified healthcare providers for diagnosis and treatment. In emergencies, call 112 or your local emergency services immediately.
          </p>
        </Card>
      </section>
    </div>
  );
};

export default Index;
