import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Mic, Image as ImageIcon, FileText, Loader2, ArrowLeft } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { diagnosisService } from "@/services/diagnosisService";

interface SymptomInputProps {
  onComplete: (data: any) => void;
  onBack: () => void;
}

const SymptomInput = ({ onComplete, onBack }: SymptomInputProps) => {
  const [textSymptoms, setTextSymptoms] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        toast({
          title: "File too large",
          description: "Please upload an image smaller than 10MB",
          variant: "destructive",
        });
        return;
      }
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const startVoiceRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        audioChunksRef.current.push(event.data);
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: "audio/webm" });
        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = () => {
          const base64Audio = reader.result as string;
          // Append transcribed text to symptoms (placeholder for now)
          toast({
            title: "Voice recorded",
            description: "Processing audio... (Feature coming soon)",
          });
        };
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      toast({
        title: "Recording",
        description: "Speak your symptoms clearly",
      });
    } catch (error) {
      toast({
        title: "Microphone access denied",
        description: "Please allow microphone access to use voice input",
        variant: "destructive",
      });
    }
  };

  const stopVoiceRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const handleSubmit = async () => {
    if (!textSymptoms.trim() && !imageFile) {
      toast({
        title: "Input required",
        description: "Please describe your symptoms or upload an image",
        variant: "destructive",
      });
      return;
    }

    setIsAnalyzing(true);

    try {
      let imageBase64 = null;
      if (imageFile) {
        const reader = new FileReader();
        imageBase64 = await new Promise((resolve) => {
          reader.onloadend = () => resolve(reader.result);
          reader.readAsDataURL(imageFile);
        });
      }

      // Get AI diagnosis
      const diagnosisData = await diagnosisService.getDiagnosis(textSymptoms, imageBase64);
      
      // Save diagnosis to database
      const saveResult = await diagnosisService.saveDiagnosis({
        symptoms: textSymptoms,
        image_url: imageBase64,
        image_analysis: diagnosisData.image_analysis,
        diagnoses: diagnosisData.diagnoses,
        reasoning: diagnosisData.reasoning,
        precautions: diagnosisData.precautions,
        home_remedies: diagnosisData.home_remedies,
        medications: diagnosisData.medications,
        triage_timing: diagnosisData.triage_timing,
        confidence_score: diagnosisData.diagnoses?.[0]?.confidence || 0
      });

      // Pass both diagnosis data and session info to results
      onComplete({
        ...diagnosisData,
        session_id: saveResult.session_id,
        result_id: saveResult.result_id
      });
    } catch (error) {
      console.error("Diagnosis error:", error);
      toast({
        title: "Analysis failed",
        description: "Unable to process your symptoms. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted py-12 px-4">
      <div className="container mx-auto max-w-3xl">
        <Button 
          variant="ghost" 
          onClick={onBack}
          className="mb-6"
        >
          <ArrowLeft className="mr-2 h-4 w-4" /> Back
        </Button>

        <Card className="p-8">
          <h2 className="text-3xl font-bold mb-2 text-center">Describe Your Symptoms</h2>
          <p className="text-muted-foreground text-center mb-8">
            Use text, voice, or images to help us understand your condition
          </p>

          <div className="space-y-6">
            {/* Text Input */}
            <div>
              <Label htmlFor="symptoms" className="flex items-center gap-2 mb-2">
                <FileText className="w-4 h-4" />
                Text Description
              </Label>
              <Textarea
                id="symptoms"
                placeholder="Describe your symptoms in detail (e.g., 'Sharp pain in lower right abdomen for 2 days, fever, nausea')"
                value={textSymptoms}
                onChange={(e) => setTextSymptoms(e.target.value)}
                className="min-h-32 resize-none"
              />
            </div>

            {/* Voice Input */}
            <div>
              <Label className="flex items-center gap-2 mb-2">
                <Mic className="w-4 h-4" />
                Voice Input
              </Label>
              <Button
                type="button"
                variant={isRecording ? "destructive" : "outline"}
                onClick={isRecording ? stopVoiceRecording : startVoiceRecording}
                className="w-full"
              >
                {isRecording ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Recording... (Click to stop)
                  </>
                ) : (
                  <>
                    <Mic className="mr-2 h-4 w-4" />
                    Record Voice
                  </>
                )}
              </Button>
            </div>

            {/* Image Upload */}
            <div>
              <Label className="flex items-center gap-2 mb-2">
                <ImageIcon className="w-4 h-4" />
                Upload Image (wounds, rashes, etc.)
              </Label>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
                className="w-full"
              >
                <ImageIcon className="mr-2 h-4 w-4" />
                {imageFile ? "Change Image" : "Select Image"}
              </Button>
              {imagePreview && (
                <div className="mt-4">
                  <img
                    src={imagePreview}
                    alt="Preview"
                    className="max-h-64 mx-auto rounded-lg border-2 border-border"
                  />
                </div>
              )}
            </div>

            {/* Submit Button */}
            <Button
              onClick={handleSubmit}
              disabled={isAnalyzing}
              className="w-full py-6 text-lg bg-primary hover:bg-primary/90"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Analyzing...
                </>
              ) : (
                "Analyze Symptoms"
              )}
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default SymptomInput;
