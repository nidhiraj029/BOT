import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  AlertCircle, 
  Home, 
  Pill, 
  Clock, 
  Download,
  ThumbsUp,
  ThumbsDown,
  RefreshCw
} from "lucide-react";
import { diagnosisService } from "@/services/diagnosisService";
import { useToast } from "@/hooks/use-toast";

interface DiagnosisResultsProps {
  data: any;
  onReset: () => void;
}

const DiagnosisResults = ({ data, onReset }: DiagnosisResultsProps) => {
  const { diagnoses, reasoning, precautions, home_remedies, medications, triage_timing, session_id } = data;
  const { toast } = useToast();

  const handleDownloadReport = () => {
    // Placeholder for PDF generation
    alert("PDF report generation coming soon!");
  };

  const handleFeedback = async (helpful: boolean) => {
    if (!session_id) {
      toast({
        title: "Error",
        description: "Session ID not found. Cannot save feedback.",
        variant: "destructive",
      });
      return;
    }

    try {
      await diagnosisService.saveFeedback({
        session_id,
        helpful
      });

      toast({
        title: "Thank you!",
        description: `Your feedback has been saved (${helpful ? 'Helpful' : 'Not helpful'})`,
      });
    } catch (error) {
      console.error("Feedback error:", error);
      toast({
        title: "Feedback failed",
        description: "Unable to save your feedback. Please try again.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted py-12 px-4">
      <div className="container mx-auto max-w-4xl">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold">Diagnosis Results</h1>
          <Button variant="outline" onClick={onReset}>
            <RefreshCw className="mr-2 h-4 w-4" />
            New Analysis
          </Button>
        </div>

        {/* Triage Alert */}
        {triage_timing && (
          <Card className={`p-6 mb-6 ${
            triage_timing.includes("immediate") || triage_timing.includes("emergency") 
              ? "bg-destructive/10 border-destructive" 
              : "bg-warning/10 border-warning"
          }`}>
            <div className="flex items-start gap-3">
              <AlertCircle className={`w-6 h-6 mt-1 ${
                triage_timing.includes("immediate") || triage_timing.includes("emergency")
                  ? "text-destructive"
                  : "text-warning"
              }`} />
              <div>
                <h3 className="font-semibold mb-1">Medical Attention Timeline</h3>
                <p className="text-sm">{triage_timing}</p>
              </div>
            </div>
          </Card>
        )}

        {/* Top Diagnoses */}
        <Card className="p-6 mb-6">
          <h2 className="text-2xl font-bold mb-4">Potential Diagnoses</h2>
          <div className="space-y-4">
            {diagnoses?.map((diagnosis: any, index: number) => (
              <div key={index} className="p-4 bg-muted rounded-lg">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-semibold text-lg">{diagnosis.condition}</h3>
                  <Badge variant={index === 0 ? "default" : "secondary"}>
                    {Math.round(diagnosis.confidence * 100)}% confidence
                  </Badge>
                </div>
                <Progress value={diagnosis.confidence * 100} className="mb-2" />
                <p className="text-sm text-muted-foreground">{diagnosis.description}</p>
              </div>
            ))}
          </div>
        </Card>

        {/* Reasoning */}
        {reasoning && (
          <Card className="p-6 mb-6">
            <h2 className="text-2xl font-bold mb-4">Clinical Reasoning</h2>
            <div className="prose prose-sm max-w-none">
              <p className="text-muted-foreground whitespace-pre-line">{reasoning}</p>
            </div>
          </Card>
        )}

        {/* Precautions */}
        {precautions && precautions.length > 0 && (
          <Card className="p-6 mb-6">
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
              <AlertCircle className="w-5 h-5" />
              Precautions
            </h2>
            <ul className="space-y-2">
              {precautions.map((precaution: string, index: number) => (
                <li key={index} className="flex items-start gap-2">
                  <span className="text-primary mt-1">•</span>
                  <span className="text-sm">{precaution}</span>
                </li>
              ))}
            </ul>
          </Card>
        )}

        {/* Home Remedies */}
        {home_remedies && home_remedies.length > 0 && (
          <Card className="p-6 mb-6">
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
              <Home className="w-5 h-5" />
              Home Remedies
            </h2>
            <ul className="space-y-2">
              {home_remedies.map((remedy: string, index: number) => (
                <li key={index} className="flex items-start gap-2">
                  <span className="text-secondary mt-1">•</span>
                  <span className="text-sm">{remedy}</span>
                </li>
              ))}
            </ul>
          </Card>
        )}

        {/* Medications */}
        {medications && medications.length > 0 && (
          <Card className="p-6 mb-6">
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
              <Pill className="w-5 h-5" />
              Suggested Medications (OTC)
            </h2>
            <p className="text-xs text-muted-foreground mb-3">
              Always consult a pharmacist or doctor before taking any medication
            </p>
            <ul className="space-y-2">
              {medications.map((medication: string, index: number) => (
                <li key={index} className="flex items-start gap-2">
                  <span className="text-accent mt-1">•</span>
                  <span className="text-sm">{medication}</span>
                </li>
              ))}
            </ul>
          </Card>
        )}

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <Button 
            onClick={handleDownloadReport}
            className="flex-1"
            variant="outline"
          >
            <Download className="mr-2 h-4 w-4" />
            Download Report (PDF)
          </Button>
        </div>

        {/* Feedback */}
        <Card className="p-6">
          <h3 className="font-semibold mb-3">Was this diagnosis helpful?</h3>
          <div className="flex gap-3">
            <Button 
              variant="outline" 
              onClick={() => handleFeedback(true)}
              className="flex-1"
            >
              <ThumbsUp className="mr-2 h-4 w-4" />
              Helpful
            </Button>
            <Button 
              variant="outline" 
              onClick={() => handleFeedback(false)}
              className="flex-1"
            >
              <ThumbsDown className="mr-2 h-4 w-4" />
              Not Helpful
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default DiagnosisResults;
